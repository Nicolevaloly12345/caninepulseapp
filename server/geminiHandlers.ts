import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.CUSTOM_GEMINI_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(error: unknown, language?: string): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const isEs = language === 'es';
  if (raw.includes('PERMISSION_DENIED') || raw.includes('"code":403') || raw.includes('free tier is not available')) {
    return {
      status: 403,
      message: isEs
        ? 'Este proyecto de Google Cloud no tiene habilitado el nivel gratuito de Gemini (Error 403 PERMISSION_DENIED). Si creaste una clave gratuita en aistudio.google.com/apikey con tu cuenta personal, agrégala en las variables de entorno como CUSTOM_GEMINI_API_KEY.'
        : 'The Gemini API free tier is unavailable on this Google Cloud project (403 PERMISSION_DENIED). If you created a free key at aistudio.google.com/apikey on a personal account, add it in your environment variables as CUSTOM_GEMINI_API_KEY.',
    };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 400,
      message: isEs
        ? 'La clave de Gemini no es válida o no está configurada. Revísala en las variables de entorno (CUSTOM_GEMINI_API_KEY o GEMINI_API_KEY).'
        : 'Gemini API key is invalid or missing. Please verify CUSTOM_GEMINI_API_KEY or GEMINI_API_KEY in your environment variables.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('"code":429')) {
    return {
      status: 429,
      message: isEs
        ? `Se alcanzó el límite de cuota de la API de Gemini (429 RESOURCE_EXHAUSTED). Espera unos segundos e intenta de nuevo. Detalle: ${raw.slice(0, 180)}`
        : `Gemini API quota exceeded (429 RESOURCE_EXHAUSTED). Wait a moment and retry. Detail: ${raw.slice(0, 180)}`,
    };
  }
  return { status: 500, message: raw };
}

export interface VerifiedSource {
  title: string;
  url: string;
  publisher: string;
  verifiedByProfessional: boolean;
}

const TRUSTED_VET_PUBLISHERS: Array<{ domain: string; label: string }> = [
  { domain: 'merckvetmanual.com', label: 'Merck Veterinary Manual (DVM Reviewed)' },
  { domain: 'msdvetmanual.com', label: 'MSD Veterinary Manual (DVM Reviewed)' },
  { domain: 'avma.org', label: 'American Veterinary Medical Association (AVMA)' },
  { domain: 'vet.cornell.edu', label: 'Cornell University College of Veterinary Medicine' },
  { domain: 'aaha.org', label: 'American Animal Hospital Association (AAHA)' },
  { domain: 'vcahospitals.com', label: 'VCA Animal Hospitals (Veterinarian Authored)' },
  { domain: 'aspca.org', label: 'ASPCA Animal Poison Control Center' },
  { domain: 'petpoisonhelpline.com', label: 'Pet Poison Helpline (Veterinary Toxicology)' },
  { domain: 'vetmed.ucdavis.edu', label: 'UC Davis School of Veterinary Medicine' },
  { domain: 'veterinarypartner.vin.com', label: 'VIN Veterinary Partner (DVM Reviewed)' },
  { domain: 'wsava.org', label: 'World Small Animal Veterinary Association' },
  { domain: 'ncbi.nlm.nih.gov', label: 'NIH / PubMed Peer-Reviewed Veterinary Literature' },
  { domain: 'pmc.ncbi.nlm.nih.gov', label: 'NIH PMC Peer-Reviewed Veterinary Literature' },
  { domain: 'akc.org', label: 'American Kennel Club (Veterinary Reviewed)' },
];

function extractVerifiedSources(
  groundingChunks: Array<{ web?: { uri?: string; title?: string } }> | undefined
): VerifiedSource[] {
  if (!Array.isArray(groundingChunks)) return [];
  const seen = new Set<string>();
  const sources: VerifiedSource[] = [];

  for (const chunk of groundingChunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title;
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);

    let hostname = '';
    try {
      hostname = new URL(uri).hostname.replace(/^www\./, '').toLowerCase();
    } catch {
      continue;
    }

    const matched = TRUSTED_VET_PUBLISHERS.find(
      (p) => hostname === p.domain || hostname.endsWith('.' + p.domain)
    );

    sources.push({
      title: (title || hostname).slice(0, 140),
      url: uri,
      publisher: matched ? matched.label : hostname,
      verifiedByProfessional: Boolean(matched),
    });
  }

  sources.sort((a, b) => Number(b.verifiedByProfessional) - Number(a.verifiedByProfessional));
  return sources.slice(0, 8);
}

const CANONICAL_VET_PORTALS: VerifiedSource[] = [
  {
    title: 'Merck Veterinary Manual — Dog Owners Reference',
    url: 'https://www.merckvetmanual.com/dog-owners',
    publisher: 'Merck Veterinary Manual (DVM Reviewed)',
    verifiedByProfessional: true,
  },
  {
    title: 'AVMA Pet Care & Veterinary Resources',
    url: 'https://www.avma.org/resources-tools/pet-owners',
    publisher: 'American Veterinary Medical Association (AVMA)',
    verifiedByProfessional: true,
  },
  {
    title: 'Cornell Riney Canine Health Center',
    url: 'https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center',
    publisher: 'Cornell University College of Veterinary Medicine',
    verifiedByProfessional: true,
  },
  {
    title: 'ASPCA Animal Poison Control Center',
    url: 'https://www.aspca.org/pet-care/animal-poison-control',
    publisher: 'ASPCA Animal Poison Control Center',
    verifiedByProfessional: true,
  },
];

function withVerifiedFallback(sources: VerifiedSource[], emergencyOnly = false): VerifiedSource[] {
  if (sources.length > 0) return sources;
  return emergencyOnly
    ? [CANONICAL_VET_PORTALS[3], CANONICAL_VET_PORTALS[0], CANONICAL_VET_PORTALS[1]]
    : CANONICAL_VET_PORTALS;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  try {
    return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function normalizeToSchema<T>(
  ai: GoogleGenAI,
  rawText: string,
  schema: Record<string, unknown>
): Promise<T> {
  const parsed = extractJsonObject(rawText);
  if (parsed) {
    return parsed as T;
  }

  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown;
  for (const model of modelsToTry) {
    try {
      const fallback = await ai.models.generateContent({
        model,
        contents: `Convert the following veterinary triage notes into valid JSON matching the schema without adding or inventing any clinical claims:\n\n${rawText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: schema,
          thinkingConfig: {
            thinkingLevel: model === 'gemini-4-hydrogen' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL,
          },
        },
      });
      const text = (fallback.text ?? '{}').trim();
      return JSON.parse(text) as T;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

function shouldFallbackToLite(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const name = error instanceof Error ? error.name : '';
  return (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('"code":429') ||
    msg.includes('quota') ||
    msg.includes('aborted') ||
    name === 'AbortError' ||
    name === 'TimeoutError'
  );
}

async function generateWithFreeTierFallback(
  ai: GoogleGenAI,
  contents: unknown,
  schema: Record<string, unknown>
): Promise<{ rawText: string; groundingChunks?: Array<{ web?: { uri?: string; title?: string } }> }> {
  const attempts: Array<{ model: string; useSearch: boolean; thinkingLevel: ThinkingLevel; timeoutMs: number }> = [
    { model: 'gemini-4-hydrogen', useSearch: true, thinkingLevel: ThinkingLevel.LOW, timeoutMs: 35000 },
    { model: 'gemini-3.1-flash-lite', useSearch: false, thinkingLevel: ThinkingLevel.MINIMAL, timeoutMs: 25000 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: attempt.useSearch
          ? {
              tools: [{ googleSearch: {} }],
              thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
              abortSignal: AbortSignal.timeout(attempt.timeoutMs),
            }
          : {
              responseMimeType: 'application/json',
              responseSchema: schema,
              thinkingConfig: { thinkingLevel: attempt.thinkingLevel },
              abortSignal: AbortSignal.timeout(attempt.timeoutMs),
            },
      });

      return {
        rawText: response.text ?? '',
        groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks as
          | Array<{ web?: { uri?: string; title?: string } }>
          | undefined,
      };
    } catch (err) {
      lastError = err;
      console.warn(
        `Gemini attempt failed (model=${attempt.model}, search=${attempt.useSearch}):`,
        err instanceof Error ? err.message : String(err)
      );
      if (!shouldFallbackToLite(err)) {
        throw err;
      }
    }
  }

  throw lastError;
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isDogDetected: { type: Type.BOOLEAN },
    triageLevel: { type: Type.STRING, enum: ['routine', 'monitor', 'urgent_vet', 'emergency_now'] },
    howDogFeels: { type: Type.STRING },
    illnessPossibilities: { type: Type.STRING },
    visualObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
    limitationsFromPhoto: { type: Type.ARRAY, items: { type: Type.STRING } },
    imageQualityStatus: { type: Type.STRING, enum: ['clear', 'moderate', 'low_quality'] },
    imageQualityNotes: { type: Type.STRING },
    actionableDo: { type: Type.ARRAY, items: { type: Type.STRING } },
    actionableAvoid: { type: Type.ARRAY, items: { type: Type.STRING } },
    vetQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
    emergencySteps: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestedComfortScore: { type: Type.INTEGER },
    suggestedEnergyScore: { type: Type.INTEGER },
    suggestedAppetiteScore: { type: Type.INTEGER },
  },
  required: [
    'isDogDetected',
    'triageLevel',
    'howDogFeels',
    'illnessPossibilities',
    'visualObservations',
    'limitationsFromPhoto',
    'imageQualityStatus',
    'imageQualityNotes',
    'actionableDo',
    'actionableAvoid',
    'vetQuestions',
    'emergencySteps',
    'suggestedComfortScore',
    'suggestedEnergyScore',
    'suggestedAppetiteScore',
  ],
};

const EMERGENCY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    severityLevel: { type: Type.STRING, enum: ['emergency_now', 'urgent_same_day'] },
    headline: { type: Type.STRING },
    immediateSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
    doNotDo: { type: Type.ARRAY, items: { type: Type.STRING } },
    whatToTellVet: { type: Type.ARRAY, items: { type: Type.STRING } },
    poisonWarning: { type: Type.STRING },
  },
  required: ['severityLevel', 'headline', 'immediateSteps', 'doNotDo', 'whatToTellVet', 'poisonWarning'],
};

const CHAT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    reply: { type: Type.STRING },
    escalateToEmergency: { type: Type.BOOLEAN },
    suggestedFollowUps: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['reply', 'escalateToEmergency', 'suggestedFollowUps'],
};

const LANGUAGE_MAP: Record<string, string> = {
  en: 'English',
  es: 'Spanish (Español)',
  pt: 'Portuguese (Português)',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  it: 'Italian (Italiano)',
};

export function getHealthPayload() {
  return { ok: true, service: 'caninepulse-api' };
}

export async function processAnalyzeDog(body: Record<string, unknown>): Promise<{ status: number; data: Record<string, unknown> }> {
  try {
    const {
      imageBase64,
      mimeType,
      enhancedImageBase64,
      imageMetrics,
      dogProfile,
      ownerSymptoms,
      emergencyChecklist,
      language,
    } = body as {
      imageBase64?: string;
      mimeType?: string;
      enhancedImageBase64?: string;
      imageMetrics?: {
        width: number;
        height: number;
        brightness: number;
        contrast: number;
        sharpness: number;
        wasEnhanced: boolean;
      };
      dogProfile?: {
        name?: string;
        breed?: string;
        ageYears?: number;
        weightKg?: number;
        sex?: string;
        allergies?: string;
        medications?: string;
      };
      ownerSymptoms?: string;
      emergencyChecklist?: string[];
      language?: string;
    };

    const targetLanguage = LANGUAGE_MAP[language || 'en'] || language || 'English';

    if (!imageBase64 || !mimeType) {
      return {
        status: 400,
        data: { error: 'A dog photo (imageBase64 and mimeType) is required.' },
      };
    }

    const ai = getGeminiClient();

    const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [
      {
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      },
    ];

    if (enhancedImageBase64) {
      parts.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: enhancedImageBase64,
        },
      });
    }

    const dogContext = dogProfile
      ? `Dog Patient Profile: Name=${dogProfile.name || 'Unnamed'}, Breed=${dogProfile.breed || 'Mixed/Unknown'}, Age=${dogProfile.ageYears ?? 'Unknown'} yrs, Weight=${dogProfile.weightKg ?? 'Unknown'} kg, Sex=${dogProfile.sex || 'Unknown'}, Allergies=${dogProfile.allergies || 'None listed'}, Medications=${dogProfile.medications || 'None listed'}.`
      : 'Dog Patient Profile: Not linked yet (general canine assessment).';

    const metricsContext = imageMetrics
      ? `Client Image Pre-Flight Metrics: ${imageMetrics.width}x${imageMetrics.height}px, Brightness=${Math.round(imageMetrics.brightness)}/255, Contrast=${Math.round(imageMetrics.contrast)}, Sharpness=${Math.round(imageMetrics.sharpness)}, EnhancedFrameAttached=${Boolean(enhancedImageBase64)}.`
      : '';

    const checklistContext =
      Array.isArray(emergencyChecklist) && emergencyChecklist.length > 0
        ? `CRITICAL OWNER-REPORTED RED FLAGS: ${emergencyChecklist.join(', ')}.`
        : 'Owner-reported emergency red flags: None selected.';

    const promptText = [
      'You are a careful, evidence-based veterinary triage assistant focused strictly on DOGS (canine medicine).',
      `OUTPUT LANGUAGE REQUIREMENT: Write all human-readable narrative values and array items strictly in ${targetLanguage}. Keep JSON property keys and enum values ("routine"|"monitor"|"urgent_vet"|"emergency_now" and "clear"|"moderate"|"low_quality") in English.`,
      'CRITICAL TRUTHFULNESS RULES:',
      '1. Never invent, guess, or fabricate facts, vital signs, diagnoses, or URLs. State only what is visibly observable in the image(s) or explicitly reported by the owner.',
      '2. Use the Google Search tool to consult authoritative, veterinarian-reviewed sources ONLY (prefer merckvetmanual.com, avma.org, vet.cornell.edu, aaha.org, vcahospitals.com, aspca.org, vetmed.ucdavis.edu, veterinarypartner.vin.com) for any illness indicators, care steps, and emergency protocols.',
      '3. If the photo is blurry, dim, dark, pixelated, or distant, inspect both the original and contrast-enhanced images (if provided), extract what reliable posture/coat/eye/demeanor cues remain visible, classify imageQualityStatus accurately ("clear", "moderate", or "low_quality"), and give practical retake tips in imageQualityNotes.',
      '4. If the photo does NOT show a dog, set isDogDetected to false, explain clearly in howDogFeels, and do not invent canine clinical findings.',
      '5. If ANY red-flag symptom is visible OR listed in CRITICAL OWNER-REPORTED RED FLAGS, set triageLevel to "emergency_now" and provide immediate, safe stabilization steps in emergencySteps.',
      '6. Explicitly populate limitationsFromPhoto explaining what cannot be determined from a photograph alone (e.g., fever, heart auscultation, pain palpation, bloodwork).',
      '',
      dogContext,
      metricsContext,
      `Owner Observations / Symptoms: ${ownerSymptoms?.trim() || 'No additional text notes provided.'}`,
      checklistContext,
      '',
      'Return ONLY a single valid JSON object (no extra prose outside JSON) with these exact fields:',
      '- isDogDetected (boolean)',
      '- triageLevel ("routine" | "monitor" | "urgent_vet" | "emergency_now")',
      '- howDogFeels (string: clear, empathetic explanation of how the dog appears to feel based on posture, ears, eyes, facial tension, coat, and owner notes)',
      '- illnessPossibilities (string: honest, non-fabricated clinical summary of whether the dog shows signs of illness or stress, strictly grounded in veterinary references and distinguishing possibilities from confirmed diagnosis)',
      '- visualObservations (string[]: objective visual findings from the photo)',
      '- limitationsFromPhoto (string[]: things a licensed vet must check in person)',
      '- imageQualityStatus ("clear" | "moderate" | "low_quality")',
      '- imageQualityNotes (string: assessment of lighting/focus and how to improve photo if needed)',
      '- actionableDo (string[]: safe, practical care steps for the owner)',
      '- actionableAvoid (string[]: unsafe actions or human meds/mistakes to avoid)',
      '- vetQuestions (string[]: focused clinical questions the owner can ask their veterinarian)',
      '- emergencySteps (string[]: immediate stabilization actions if urgent/emergency, or warning signs that require immediate ER care)',
      '- suggestedComfortScore (integer 1-10, 10=very comfortable)',
      '- suggestedEnergyScore (integer 1-10, 10=normal alert energy)',
      '- suggestedAppetiteScore (integer 1-10, 10=normal appetite/hydration based on notes, default 7 if unknown)',
    ].join('\n');

    parts.push({ text: promptText });

    const { rawText, groundingChunks } = await generateWithFreeTierFallback(
      ai,
      { parts },
      ANALYSIS_RESPONSE_SCHEMA
    );
    const verifiedSources = withVerifiedFallback(extractVerifiedSources(groundingChunks));

    const structured = await normalizeToSchema<Record<string, unknown>>(
      ai,
      rawText,
      ANALYSIS_RESPONSE_SCHEMA
    );

    if (Array.isArray(emergencyChecklist) && emergencyChecklist.length > 0) {
      structured.triageLevel = 'emergency_now';
    }

    return {
      status: 200,
      data: {
        ...structured,
        verifiedSources,
      },
    };
  } catch (error) {
    console.error('Error in /api/analyze-dog:', error);
    const formatted = formatGeminiError(error, typeof body?.language === 'string' ? body.language : undefined);
    return { status: formatted.status, data: { error: formatted.message } };
  }
}

export async function processEmergencyGuidance(
  body: Record<string, unknown>
): Promise<{ status: number; data: Record<string, unknown> }> {
  try {
    const { symptoms, details, dogProfile, language } = body as {
      symptoms?: string[];
      details?: string;
      dogProfile?: { name?: string; breed?: string; ageYears?: number; weightKg?: number };
      language?: string;
    };

    const targetLanguage = LANGUAGE_MAP[language || 'en'] || language || 'English';

    if ((!symptoms || symptoms.length === 0) && !details?.trim()) {
      return {
        status: 400,
        data: { error: 'Select at least one emergency sign or describe the situation.' },
      };
    }

    const ai = getGeminiClient();

    const prompt = [
      'You are an emergency canine veterinary triage assistant.',
      `OUTPUT LANGUAGE REQUIREMENT: Write all human-readable narrative values and array items strictly in ${targetLanguage}. Keep JSON property keys and severityLevel enum ("emergency_now" | "urgent_same_day") in English.`,
      'Search authoritative veterinary emergency and toxicology sources (ASPCA Animal Poison Control, Merck Veterinary Manual, AVMA, Pet Poison Helpline, AAHA) using Google Search.',
      'Do NOT invent dosages for human medications or tell the owner to induce vomiting unless veterinary toxicology guidelines explicitly confirm it is safe for that specific situation (and always advise calling a vet/poison control first).',
      `Dog Info: ${dogProfile ? `${dogProfile.name || 'Dog'}, ${dogProfile.breed || 'Unknown breed'}, ${dogProfile.weightKg ?? 'Unknown'} kg, ${dogProfile.ageYears ?? 'Unknown'} yrs` : 'Unknown weight/breed'}.`,
      `Selected Red Flags: ${(symptoms || []).join(', ') || 'None selected'}.`,
      `Owner Description: ${details?.trim() || 'None provided'}.`,
      '',
      'Return ONLY a single JSON object with keys:',
      '- severityLevel ("emergency_now" | "urgent_same_day")',
      '- headline (string)',
      '- immediateSteps (string[]: calm, prioritized stabilization steps right now)',
      '- doNotDo (string[]: critical mistakes to avoid while transporting to the vet)',
      '- whatToTellVet (string[]: key details to report on the phone to the emergency clinic)',
      '- poisonWarning (string: toxin/medication caution if applicable, or general ER transport note)',
    ].join('\n');

    const { rawText, groundingChunks } = await generateWithFreeTierFallback(
      ai,
      prompt,
      EMERGENCY_RESPONSE_SCHEMA
    );
    const verifiedSources = withVerifiedFallback(extractVerifiedSources(groundingChunks), true);

    const structured = await normalizeToSchema<Record<string, unknown>>(
      ai,
      rawText,
      EMERGENCY_RESPONSE_SCHEMA
    );

    return {
      status: 200,
      data: {
        ...structured,
        verifiedSources,
      },
    };
  } catch (error) {
    console.error('Error in /api/emergency-guidance:', error);
    const formatted = formatGeminiError(error, typeof body?.language === 'string' ? body.language : undefined);
    return { status: formatted.status, data: { error: formatted.message } };
  }
}

export async function processVetChat(
  body: Record<string, unknown>
): Promise<{ status: number; data: Record<string, unknown> }> {
  try {
    const { message, history, dogProfile, analysisSummary, ownerSymptoms, language } = body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
      dogProfile?: {
        name?: string;
        breed?: string;
        ageYears?: number;
        weightKg?: number;
        sex?: string;
        allergies?: string;
        medications?: string;
      };
      analysisSummary?: {
        triageLevel?: string;
        howDogFeels?: string;
        illnessPossibilities?: string;
        visualObservations?: string[];
      } | null;
      ownerSymptoms?: string;
      language?: string;
    };

    const targetLanguage = LANGUAGE_MAP[language || 'en'] || language || 'English';

    if (!message || !message.trim()) {
      return {
        status: 400,
        data: { error: 'Please enter a question for the veterinary assistant.' },
      };
    }

    const ai = getGeminiClient();

    const dogContext = dogProfile
      ? `Dog Profile: Name=${dogProfile.name || 'Unnamed'}, Breed=${dogProfile.breed || 'Unknown'}, Age=${dogProfile.ageYears ?? 'Unknown'} yrs, Weight=${dogProfile.weightKg ?? 'Unknown'} kg, Sex=${dogProfile.sex || 'Unknown'}, Allergies=${dogProfile.allergies || 'None listed'}, Medications=${dogProfile.medications || 'None listed'}.`
      : 'Dog Profile: General canine patient.';

    const photoContext = analysisSummary
      ? `Recent Photo Triage Context: Triage=${analysisSummary.triageLevel || 'unknown'}, Assessment=${analysisSummary.howDogFeels || ''}, Potential Indicators=${analysisSummary.illnessPossibilities || ''}, Visual Cues=${(analysisSummary.visualObservations || []).join('; ')}.`
      : 'No photo has been analyzed yet in this session; answer based on the owner question and dog profile.';

    const recentTurns = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m) => `${m.role === 'user' ? 'Owner' : 'Vet Assistant'}: ${m.text}`)
          .join('\n')
      : '';

    const prompt = [
      'You are CaninePulse, an interactive, empathetic, evidence-based veterinary triage assistant strictly focused on DOGS.',
      `OUTPUT LANGUAGE REQUIREMENT: Write "reply" and all items in "suggestedFollowUps" strictly in ${targetLanguage}.`,
      'CRITICAL TRUTHFULNESS & SAFETY RULES:',
      '1. Never fabricate diagnoses, vital signs, lab results, URLs, or human-medication dosages. Never tell the owner to give human painkillers (like ibuprofen, acetaminophen/paracetamol, naproxen) or induce vomiting without direct vet/poison-control instruction.',
      '2. Use Google Search to verify veterinary facts against licensed sources (merckvetmanual.com, avma.org, vet.cornell.edu, aaha.org, vcahospitals.com, aspca.org, vetmed.ucdavis.edu) when relevant.',
      '3. Keep replies clear, warm, practical, and structured in short readable paragraphs or bullet points.',
      '4. Set escalateToEmergency=true ONLY if the owner describes red-flag signs (breathing distress, pale/blue gums, bloat/retching, collapse, seizure, toxin ingestion, heavy bleeding, severe acute pain).',
      '5. Provide 2 or 3 short, relevant follow-up questions the owner might naturally ask next in suggestedFollowUps.',
      '',
      dogContext,
      photoContext,
      ownerSymptoms?.trim() ? `Initial Owner Notes: ${ownerSymptoms.trim()}` : '',
      recentTurns ? `\nConversation History:\n${recentTurns}` : '',
      `\nCurrent Owner Question: ${message.trim()}`,
      '',
      'Return ONLY a valid JSON object with exact keys:',
      '- reply (string)',
      '- escalateToEmergency (boolean)',
      '- suggestedFollowUps (string[]: 2 to 3 short follow-up questions)',
    ]
      .filter(Boolean)
      .join('\n');

    const { rawText, groundingChunks } = await generateWithFreeTierFallback(
      ai,
      prompt,
      CHAT_RESPONSE_SCHEMA
    );
    const verifiedSources = withVerifiedFallback(extractVerifiedSources(groundingChunks));

    const structured = await normalizeToSchema<Record<string, unknown>>(
      ai,
      rawText,
      CHAT_RESPONSE_SCHEMA
    );

    return {
      status: 200,
      data: {
        reply: typeof structured.reply === 'string' ? structured.reply : '',
        escalateToEmergency: Boolean(structured.escalateToEmergency),
        suggestedFollowUps: Array.isArray(structured.suggestedFollowUps)
          ? structured.suggestedFollowUps.slice(0, 3)
          : [],
        verifiedSources,
      },
    };
  } catch (error) {
    console.error('Error in /api/vet-chat:', error);
    const formatted = formatGeminiError(error, typeof body?.language === 'string' ? body.language : undefined);
    return { status: formatted.status, data: { error: formatted.message } };
  }
}

export type ServerlessReq = IncomingMessage & { body?: unknown };
export type ServerlessRes = ServerResponse;

export function sendJson(res: ServerlessRes, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(
  req: ServerlessReq,
  maxBytes = 15 * 1024 * 1024
): Promise<Record<string, unknown>> {
  if (req.body !== undefined) {
    if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) {
      return req.body as Record<string, unknown>;
    }
    if (typeof req.body === 'string') {
      return (req.body.trim() ? JSON.parse(req.body) : {}) as Record<string, unknown>;
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf8');
      return (str.trim() ? JSON.parse(str) : {}) as Record<string, unknown>;
    }
  }

  return await new Promise<Record<string, unknown>>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer | string) => {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        reject(new Error('Request payload too large.'));
        req.destroy();
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch {
        reject(new Error('Invalid JSON request body.'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}
