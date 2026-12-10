export type AppLanguage = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it';

export const LANGUAGE_OPTIONS: Array<{ code: AppLanguage; label: string; nativeName: string }> = [
  { code: 'es', label: 'Spanish', nativeName: 'Español' },
  { code: 'en', label: 'English', nativeName: 'English' },
  { code: 'pt', label: 'Portuguese', nativeName: 'Português' },
  { code: 'fr', label: 'French', nativeName: 'Français' },
  { code: 'de', label: 'German', nativeName: 'Deutsch' },
  { code: 'it', label: 'Italian', nativeName: 'Italiano' },
];

export const LANGUAGE_FULL_NAMES: Record<AppLanguage, string> = {
  en: 'English',
  es: 'Spanish (Español)',
  pt: 'Portuguese (Português)',
  fr: 'French (Français)',
  de: 'German (Deutsch)',
  it: 'Italian (Italiano)',
};

export function detectInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem('caninepulse_lang') as AppLanguage | null;
  if (saved && saved in LANGUAGE_FULL_NAMES) return saved;
  const nav = (window.navigator.language || 'en').slice(0, 2).toLowerCase() as AppLanguage;
  return nav in LANGUAGE_FULL_NAMES ? nav : 'en';
}

export interface Translations {
  nav: {
    photo: string;
    emergency: string;
    trends: string;
    math: string;
    records: string;
    mobilePhoto: string;
    mobileEmergency: string;
    mobileTrends: string;
    mobileMath: string;
    mobileRecords: string;
    signIn: string;
    myProfile: string;
    languageLabel: string;
  };
  footer: string;
  pwa: {
    installApp: string;
    installIOS: string;
    modalTitle: string;
    modalDesc: string;
    gotIt: string;
    offline: string;
  };
  photo: {
    kicker: string;
    heroTitle: string;
    heroBody: string;
    takePhoto: string;
    uploadPhoto: string;
    trySample: string;
    samplePromptNote: string;
    feat1Title: string;
    feat1Desc: string;
    feat2Title: string;
    feat2Desc: string;
    feat3Title: string;
    feat3Desc: string;
    submittedTitle: string;
    brightness: string;
    autoEnhanced: string;
    goodClarity: string;
    change: string;
    lowLightBanner: string;
    enhanced: string;
    original: string;
    dogDetailsTitle: string;
    selectSavedDog: string;
    dogName: string;
    breed: string;
    ageYears: string;
    weightKg: string;
    symptomsLabel: string;
    symptomsPlaceholder: string;
    redFlagsPrompt: string;
    redFlags: string[];
    analyzeBtn: string;
    analyzingBtn: string;
    readyTitle: string;
    readyBody: string;
    evaluatingTitle: string;
    downloadPdf: string;
    saveRecord: string;
    savedRecord: string;
    createProfilePrompt: string;
    immediateStepsTitle: string;
    find24hVet: string;
    howFeelsTitle: string;
    illnessTitle: string;
    visualObsTitle: string;
    limitationsTitle: string;
    photoQualityLabel: string;
    doTitle: string;
    avoidTitle: string;
    vetQuestionsTitle: string;
    sourcesTitle: string;
    verifiedAuthority: string;
    noSourcesNote: string;
    cameraTitle: string;
    cameraHint: string;
    captureBtn: string;
    manualPdfBtn: string;
    manualSummaryNote: string;
    manualNoAiLimitation: string;
    openEmergencyBtn: string;
    trustedResourcesTitle: string;
    chatTitle: string;
    chatSub: string;
    chatPlaceholder: string;
    chatSendBtn: string;
    chatThinking: string;
    chatClear: string;
    chatEmergencyWarn: string;
    chatStarterWithPhoto: string[];
    chatStarterGeneral: string[];
    triage: {
      routineLabel: string;
      routineSummary: string;
      monitorLabel: string;
      monitorSummary: string;
      urgentLabel: string;
      urgentSummary: string;
      emergencyLabel: string;
      emergencySummary: string;
    };
  };
  emergency: {
    kicker: string;
    title: string;
    body: string;
    find24hVet: string;
    callPrimaryVet: string;
    selectTitle: string;
    activePatient: string;
    selectSub: string;
    signs: string[];
    detailsLabel: string;
    detailsPlaceholder: string;
    getGuidanceBtn: string;
    loadingGuidanceBtn: string;
    emptyTitle: string;
    emptyBody: string;
    loadingTitle: string;
    immediateER: string;
    urgentSameDay: string;
    pdfBtn: string;
    doNowTitle: string;
    avoidTitle: string;
    tellVetTitle: string;
    poisonNoteLabel: string;
    sourcesTitle: string;
  };
  trends: {
    signInTitle: string;
    signInBody: string;
    signInBtn: string;
    noDogTitle: string;
    noDogBody: string;
    createDogBtn: string;
    patientLabel: string;
    horizonLabel: string;
    exportPdfBtn: string;
    declineTitle: string;
    avgComfort: string;
    avgEnergy: string;
    avgAppetite: string;
    latestWeight: string;
    chartTitle: string;
    chartSub: string;
    comfort: string;
    energy: string;
    appetite: string;
    noLogs: string;
    historyTitle: string;
    colDate: string;
    colHydration: string;
    colNotes: string;
    colAction: string;
    checkinTitle: string;
    checkinSub: string;
    dateLabel: string;
    weightLabel: string;
    hydrationLabel: string;
    hydrationNormal: string;
    hydrationReduced: string;
    hydrationExcessive: string;
    hydrationUnknown: string;
    symptomsLabel: string;
    notesLabel: string;
    saveCheckinBtn: string;
    savedCheckinMsg: string;
  };
  records: {
    signInTitle: string;
    signInBody: string;
    signInBtn: string;
    signOut: string;
    preferredClinic: string;
    clinicPhone: string;
    saveClinic: string;
    saving: string;
    patientsTitle: string;
    patientsSub: string;
    addDogBtn: string;
    newDogTitle: string;
    editDogTitle: string;
    nameLabel: string;
    breedLabel: string;
    ageLabel: string;
    weightLabel: string;
    sexLabel: string;
    male: string;
    female: string;
    unknown: string;
    neuteredLabel: string;
    microchipLabel: string;
    vetClinicLabel: string;
    vetPhoneLabel: string;
    allergiesLabel: string;
    medicationsLabel: string;
    notesLabel: string;
    cancel: string;
    saveChanges: string;
    createProfile: string;
    noDogsYet: string;
    activeSelected: string;
    setActive: string;
    savedAssessmentsTitle: string;
    savedAssessmentsSub: string;
    noAssessmentsYet: string;
    vetPdfBtn: string;
    ownerNotesLabel: string;
    editNote: string;
    saveNote: string;
  };
  math: {
    kicker: string;
    title: string;
    body: string;
    syncedWithDog: string;
    customMode: string;
    sec1Title: string;
    sec1Sub: string;
    weightLabel: string;
    factorLabel: string;
    factors: Array<{ id: string; label: string; k: number }>;
    rerLabel: string;
    merLabel: string;
    hydrationLabel: string;
    sublinearNote: string;
    allometricLegendPower: string;
    allometricLegendLinear: string;
    sec2Title: string;
    sec2Sub: string;
    ageLabel: string;
    epiResultLabel: string;
    linearMythLabel: string;
    yearsUnit: string;
    epiLegendLog: string;
    epiLegendLinear: string;
    sec3Title: string;
    sec3Sub: string;
    usingRealLogs: string;
    usingSampleLogs: string;
    metricLabel: string;
    meanLabel: string;
    stdDevLabel: string;
    slopeLabel: string;
    r2Label: string;
    equationLabel: string;
    trendImproving: string;
    trendStable: string;
    trendDeclining: string;
    sec4Title: string;
    sec4Sub: string;
    redLabel: string;
    greenLabel: string;
    blueLabel: string;
    gammaLabel: string;
    luminanceOut: string;
    gammaOut: string;
    laplacianExplain: string;
  };
  pdf: {
    title: string;
    generated: string;
    owner: string;
    priorityPrefix: string;
    sec1: string;
    sec2: string;
    sec3: string;
    sec4: string;
    sec5: string;
    sec6: string;
    sec7: string;
    secChat: string;
    patientName: string;
    breedMix: string;
    ageWeightSex: string;
    allergies: string;
    medications: string;
    primaryVet: string;
    ownerNotes: string;
    howFeels: string;
    illness: string;
    clarity: string;
    visualCues: string;
    limitations: string;
    doRec: string;
    avoidRec: string;
    questionsRec: string;
    disclaimer: string;
  };
}

const EN: Translations = {
  nav: {
    photo: 'Photo Check',
    emergency: 'Emergency',
    trends: 'Health Trends',
    math: 'Canine Math',
    records: 'Dog Profiles',
    mobilePhoto: 'Photo',
    mobileEmergency: 'Emergency',
    mobileTrends: 'Trends',
    mobileMath: 'Math',
    mobileRecords: 'Profiles',
    signIn: 'Sign In',
    myProfile: 'My Profile',
    languageLabel: 'Language',
  },
  footer:
    'CaninePulse · Veterinary-grounded photo triage & pet wellness records. Not a substitute for an in-person DVM examination.',
  pwa: {
    installApp: 'Install App',
    installIOS: 'Install on iOS',
    modalTitle: 'Install CaninePulse on Your Device',
    modalDesc:
      'Access camera triage, emergency protocols, and saved pet records directly from your home screen or desktop.',
    gotIt: 'Got It',
    offline: 'Offline mode — cached records remain available; photo AI requires connection.',
  },
  photo: {
    kicker: 'Canine Photo Wellness Triage · Grounded in Licensed Veterinary Literature',
    heroTitle: 'Understand how your dog feels from any photo — clear or low-light.',
    heroBody:
      'Take or upload a photo of your dog. CaninePulse enhances dark or blurry frames, evaluates posture and visible illness indicators without inventing clinical facts, delivers immediate emergency steps when needed, and creates a veterinarian-ready PDF report.',
    takePhoto: 'Take Dog Photo',
    uploadPhoto: 'Upload Photo',
    trySample: 'Try Sample Dog',
    samplePromptNote: 'Resting quietly on rug; owner checking overall comfort and alertness.',
    feat1Title: 'Low-Quality Photo Recovery',
    feat1Desc: 'Auto-balances dim lighting and sharpness before veterinary evaluation.',
    feat2Title: 'Verified Vet Sources Only',
    feat2Desc: 'Live search citations from Merck Vet Manual, AVMA, Cornell, VCA, and ASPCA.',
    feat3Title: 'Instant Vet PDF & Trends',
    feat3Desc: 'Export structured clinical handoff PDFs and track comfort over time.',
    submittedTitle: 'Submitted Dog Photo',
    brightness: 'Brightness',
    autoEnhanced: 'Auto-enhanced for clarity',
    goodClarity: 'Good clarity',
    change: 'Change',
    lowLightBanner: 'Low-light or soft focus detected. Both frames are sent to the AI.',
    enhanced: 'Enhanced',
    original: 'Original',
    dogDetailsTitle: 'Dog Details & Symptoms',
    selectSavedDog: 'Select Saved Dog Profile',
    dogName: 'Dog Name',
    breed: 'Breed',
    ageYears: 'Age (years)',
    weightKg: 'Weight (kg)',
    symptomsLabel: 'What have you noticed? (behavior, appetite, duration)',
    symptomsPlaceholder:
      'Describe energy level, eating/drinking, limping, vomiting, scratching, or when symptoms started...',
    redFlagsPrompt: 'Check any urgent red-flag signs present right now:',
    redFlags: [
      'Pale, white, or bluish gums',
      'Labored or open-mouth breathing at rest',
      'Swollen, hard belly or unproductive retching',
      'Seizure, fainting, or inability to stand',
      'Suspected toxin, chocolate, xylitol, or medication ingestion',
      'Active bleeding or severe trauma',
    ],
    analyzeBtn: 'Analyze Dog Photo',
    analyzingBtn: 'Checking Verified Veterinary Sources...',
    readyTitle: 'Ready for Grounded Canine Assessment',
    readyBody:
      'Add any symptom notes or red-flag checks on the left, then select Analyze Dog Photo to evaluate comfort, potential illness indicators, verified veterinary references, and generate your veterinarian PDF.',
    evaluatingTitle: 'Evaluating visual cues and querying veterinarian-reviewed references...',
    downloadPdf: 'Download Vet PDF',
    saveRecord: 'Save to Record',
    savedRecord: 'Saved to Record',
    createProfilePrompt: 'Create Dog Profile',
    immediateStepsTitle: 'Immediate Emergency Stabilization Steps',
    find24hVet: 'Find 24h Emergency Vet Near Me',
    howFeelsTitle: 'How Your Dog Appears to Feel',
    illnessTitle: 'Potential Illness Indicators & Clinical Context',
    visualObsTitle: 'Direct Visual Observations',
    limitationsTitle: 'What a Photo Cannot Confirm',
    photoQualityLabel: 'Photo Quality Assessment:',
    doTitle: 'Actionable Next Steps (Do)',
    avoidTitle: 'What to Avoid',
    vetQuestionsTitle: 'Questions to Share With Your Veterinarian',
    sourcesTitle: 'Verified Veterinary Reference Sources',
    verifiedAuthority: 'Verified Veterinary Authority',
    noSourcesNote: 'General veterinary guidance applied. Always consult a licensed DVM for confirmation.',
    cameraTitle: 'Frame Your Dog Clearly (Natural Light Helps)',
    cameraHint: 'Keep your dog calm; low-light photos are enhanced automatically.',
    captureBtn: 'Capture Photo',
    manualPdfBtn: 'Download Photo & Notes PDF (No AI)',
    manualSummaryNote: 'Owner-recorded photo and symptom summary prepared for veterinary consultation (AI analysis was not run).',
    manualNoAiLimitation: 'AI evaluation was unavailable; a licensed veterinarian should review the attached photo and owner notes directly.',
    openEmergencyBtn: 'Open Emergency Guide',
    trustedResourcesTitle: 'Verified Veterinary Portals (Direct Access)',
    chatTitle: 'Interactive Veterinary Assistant',
    chatSub: 'Ask follow-up questions about your dog, home care, warning signs, or what to tell your vet.',
    chatPlaceholder: 'Ask about appetite, hydration, pain signs, or next steps...',
    chatSendBtn: 'Ask AI',
    chatThinking: 'Checking veterinary guidance...',
    chatClear: 'Clear chat',
    chatEmergencyWarn: 'Urgent signs mentioned — open the Emergency Guide or contact a 24h vet clinic right away.',
    chatStarterWithPhoto: [
      'What specific signs should I monitor over the next 12 hours?',
      'Is it safe to offer food and water right now?',
      'What should I check to know if this needs an urgent vet visit?',
    ],
    chatStarterGeneral: [
      'How can I check my dog’s gum color and hydration safely at home?',
      'What signs mean my dog is in pain even if not whining?',
      'When does vomiting or lethargy require an emergency clinic?',
    ],
    triage: {
      routineLabel: 'Routine Wellness',
      routineSummary: 'Visual cues appear calm and comfortable. Continue normal monitoring.',
      monitorLabel: 'Monitor Closely',
      monitorSummary:
        'Mild discomfort or subtle signs noted. Track over 12–24 hours and consult a vet if persistent.',
      urgentLabel: 'Urgent Vet Visit',
      urgentSummary: 'Signs suggest prompt veterinary evaluation today or within 24 hours.',
      emergencyLabel: 'Emergency Veterinary Care Now',
      emergencySummary:
        'Potential critical emergency. Begin stabilization steps and contact an ER clinic immediately.',
    },
  },
  emergency: {
    kicker: 'Immediate Canine Emergency Triage',
    title: 'Stabilization guidance while you contact an emergency veterinarian.',
    body: 'If your dog is struggling to breathe, actively seizing, bleeding heavily, or has a swollen hard abdomen, start transport to the nearest 24-hour veterinary hospital immediately and call ahead.',
    find24hVet: 'Find 24h Emergency Vet',
    callPrimaryVet: 'Call Primary Vet',
    selectTitle: 'Select Urgent Symptoms or Exposure',
    activePatient: 'Active patient:',
    selectSub: 'Select any matching signs below for immediate verified stabilization steps.',
    signs: [
      'Pale, white, blue, or gray gums',
      'Difficulty breathing, choking, or open-mouth panting at rest',
      'Swollen, tight abdomen with unsuccessful vomiting (bloat/GDV)',
      'Active seizure, collapse, or unresponsiveness',
      'Ate chocolate, xylitol, grapes/raisins, onion, or rat poison',
      'Heavy bleeding, deep wound, or hit by vehicle',
      'Repeated vomiting/diarrhea with extreme weakness',
      'Sudden inability to walk or severe pain cries',
    ],
    detailsLabel: 'Exact substance, quantity, or timeline (e.g., "ate 2 sugar-free gums 20 mins ago")',
    detailsPlaceholder: 'Include approximate time, substance eaten, breathing rate, or trauma details...',
    getGuidanceBtn: 'Get Immediate Emergency Guidance',
    loadingGuidanceBtn: 'Loading Verified Emergency Protocol...',
    emptyTitle: 'Immediate Verified Stabilization Protocol',
    emptyBody:
      'Select critical signs or describe an urgent incident on the left to retrieve calm, step-by-step first-aid instructions verified against ASPCA, AVMA, and Merck Veterinary Manual protocols.',
    loadingTitle: 'Retrieving veterinary emergency stabilization protocol...',
    immediateER: 'Immediate ER Transport Advised',
    urgentSameDay: 'Urgent Same-Day Veterinary Evaluation',
    pdfBtn: 'Emergency Vet PDF',
    doNowTitle: 'Do This Right Now',
    avoidTitle: 'Critical Mistakes to Avoid',
    tellVetTitle: 'What to Tell the ER Vet on the Phone',
    poisonNoteLabel: 'Toxicology & Transport Note:',
    sourcesTitle: 'Verified Veterinary Emergency Sources',
  },
  trends: {
    signInTitle: 'Track Long-Term Canine Health Trends',
    signInBody:
      'Sign in securely with Google to track daily comfort, energy, appetite, hydration, and weight trends over weeks and months—and include longitudinal charts in your vet PDF reports.',
    signInBtn: 'Sign In with Google',
    noDogTitle: 'Add Your Dog Profile First',
    noDogBody:
      'Create a dog profile in Dog Profiles so CaninePulse can organize long-term comfort, appetite, and weight trends for each dog.',
    createDogBtn: 'Create Dog Profile',
    patientLabel: 'Canine Patient',
    horizonLabel: 'Time Horizon',
    exportPdfBtn: 'Export Trend PDF',
    declineTitle: 'Sustained Wellness Decline Flagged',
    avgComfort: 'Average Comfort',
    avgEnergy: 'Average Energy',
    avgAppetite: 'Average Appetite',
    latestWeight: 'Latest Logged Weight',
    chartTitle: 'Comfort, Energy & Appetite Trajectory',
    chartSub: '1 = severe distress / refusal · 10 = normal comfortable baseline',
    comfort: 'Comfort',
    energy: 'Energy',
    appetite: 'Appetite',
    noLogs:
      'No wellness entries in this date window yet. Log a daily check-in on the right or save a photo assessment.',
    historyTitle: 'Logged Check-Ins & Assessment History',
    colDate: 'Date',
    colHydration: 'Hydration',
    colNotes: 'Notes',
    colAction: 'Action',
    checkinTitle: 'Log Daily Wellness Check-In',
    checkinSub: 'Record daily comfort and appetite to detect gradual changes early.',
    dateLabel: 'Date',
    weightLabel: 'Weight (kg)',
    hydrationLabel: 'Hydration',
    hydrationNormal: 'Normal drinking',
    hydrationReduced: 'Drinking less than usual',
    hydrationExcessive: 'Drinking excessively',
    hydrationUnknown: 'Unsure',
    symptomsLabel: 'Symptoms or Observation',
    notesLabel: 'Additional Notes',
    saveCheckinBtn: 'Save Daily Check-In',
    savedCheckinMsg: 'Daily wellness entry logged to trend history.',
  },
  records: {
    signInTitle: 'Secure Pet Medical Records & Owner Profile',
    signInBody:
      'Sign in with your Google account to create private canine patient profiles, store photo triage assessments, track long-term health logs, and access records across desktop and installed mobile app.',
    signInBtn: 'Sign In with Google',
    signOut: 'Sign Out',
    preferredClinic: 'Preferred Veterinary Clinic',
    clinicPhone: 'Clinic Phone',
    saveClinic: 'Save Clinic',
    saving: 'Saving...',
    patientsTitle: 'Canine Patient Profiles',
    patientsSub: 'Keep breed, weight, allergies, and medications attached to every photo assessment and PDF report.',
    addDogBtn: 'Add Dog Profile',
    newDogTitle: 'New Dog Profile',
    editDogTitle: 'Update Dog Profile',
    nameLabel: 'Dog Name *',
    breedLabel: 'Breed / Mix *',
    ageLabel: 'Age (Years) *',
    weightLabel: 'Weight (kg) *',
    sexLabel: 'Sex',
    male: 'Male',
    female: 'Female',
    unknown: 'Unknown',
    neuteredLabel: 'Spayed / Neutered',
    microchipLabel: 'Microchip ID',
    vetClinicLabel: 'Vet Clinic Name',
    vetPhoneLabel: 'Vet Clinic Phone',
    allergiesLabel: 'Allergies',
    medicationsLabel: 'Current Medications',
    notesLabel: 'Baseline Medical Notes',
    cancel: 'Cancel',
    saveChanges: 'Save Changes',
    createProfile: 'Create Profile',
    noDogsYet: 'No dogs added yet. Click Add Dog Profile above to save your dog baseline.',
    activeSelected: 'Active Patient Selected',
    setActive: 'Set as Active Patient',
    savedAssessmentsTitle: 'Saved Photo Triage Records',
    savedAssessmentsSub: 'Re-download veterinarian consultation PDFs or update follow-up notes for saved assessments.',
    noAssessmentsYet: 'No saved photo assessments yet. Analyze a photo on the Photo Check tab and click Save to Record.',
    vetPdfBtn: 'Vet PDF',
    ownerNotesLabel: 'Owner notes:',
    editNote: 'Edit Note',
    saveNote: 'Save Note',
  },
  math: {
    kicker: 'Veterinary Biomathematics & Statistical Modeling',
    title: 'The mathematical models powering canine health and image recovery.',
    body: 'Explore the real equations used in veterinary nutrition, epigenetic aging, least-squares health trend regression, and digital image processing—synced live with your dog profile.',
    syncedWithDog: 'Synced with active patient:',
    customMode: 'Interactive Simulation (adjust values freely or select a saved dog)',
    sec1Title: '01. Kleiber Allometric Scaling & Hydration Model',
    sec1Sub: 'Metabolic energy scales sublinearly with body mass to the 0.75 power rather than linearly.',
    weightLabel: 'Body Mass W (kg)',
    factorLabel: 'Physiological Activity Factor (k)',
    factors: [
      { id: 'weight_loss', label: 'Weight loss / Low activity (k = 1.0)', k: 1.0 },
      { id: 'senior', label: 'Senior / Less active (k = 1.4)', k: 1.4 },
      { id: 'neutered', label: 'Neutered adult (k = 1.6)', k: 1.6 },
      { id: 'intact', label: 'Intact adult (k = 1.8)', k: 1.8 },
      { id: 'active', label: 'High activity / Growth (k = 2.4)', k: 2.4 },
    ],
    rerLabel: 'Resting Energy (RER)',
    merLabel: 'Daily Maintenance (MER)',
    hydrationLabel: 'Daily Water Range',
    sublinearNote: 'Notice how the teal power curve bends downward compared to a linear assumption: larger dogs need fewer kcal per kg.',
    allometricLegendPower: 'RER = 70 · W^0.75',
    allometricLegendLinear: 'Linear reference (70 · W)',
    sec2Title: '02. Logarithmic Canine Epigenetic Age Model',
    sec2Sub: 'Based on DNA methylation clocks (Wang et al., 2020), dogs age rapidly early on along a natural logarithm curve.',
    ageLabel: 'Chronological Dog Age t (years)',
    epiResultLabel: 'Epigenetic Human Equivalent',
    linearMythLabel: 'Old Linear Myth (7 · t)',
    yearsUnit: 'yrs',
    epiLegendLog: '16 · ln(t) + 31',
    epiLegendLinear: '7 · t (linear)',
    sec3Title: '03. Least-Squares Linear Regression on Wellness Logs',
    sec3Sub: 'Calculates sample mean, standard deviation, slope m, and R² to detect subtle wellness decline before symptoms escalate.',
    usingRealLogs: 'Computing from saved Firestore check-ins for',
    usingSampleLogs: 'Using a 7-day sample wellness series (sign in and log check-ins to compute your dog’s live data).',
    metricLabel: 'Tracked Variable y',
    meanLabel: 'Mean (ȳ)',
    stdDevLabel: 'Std. Dev (s)',
    slopeLabel: 'Slope (m / day)',
    r2Label: 'Fit (R²)',
    equationLabel: 'Regression Line',
    trendImproving: 'Positive slope: upward recovery trend.',
    trendStable: 'Near-zero slope: stable baseline.',
    trendDeclining: 'Negative slope: gradual decline detected — monitor closely.',
    sec4Title: '04. Digital Image Luminance, Gamma & Laplacian Math',
    sec4Sub: 'The exact pixel-level equations CaninePulse applies locally in Canvas to recover dark or blurry dog photos.',
    redLabel: 'Red (R)',
    greenLabel: 'Green (G)',
    blueLabel: 'Blue (B)',
    gammaLabel: 'Gamma Exponent (γ)',
    luminanceOut: 'Perceptual Luminance L',
    gammaOut: 'Gamma-Stretched Output',
    laplacianExplain: 'Sharpness is estimated via the discrete 2D Laplacian operator ∇²I = I(x-1,y) + I(x+1,y) + I(x,y-1) + I(x,y+1) - 4·I(x,y).',
  },
  pdf: {
    title: 'CaninePulse Veterinary Consultation Summary',
    generated: 'Generated',
    owner: 'Owner',
    priorityPrefix: 'TRIAGE PRIORITY',
    sec1: '01. Canine Patient Profile',
    sec2: '02. Comfort & Clinical Assessment Summary',
    sec3: '03. Direct Visual Observations vs. In-Person Exam Scope',
    sec4: '04. Immediate Stabilization & Warning Signs',
    sec5: '05. Actionable Care Recommendations',
    sec6: '06. Recent Longitudinal Health Trend (1-10 Scale)',
    sec7: '07. Verified Veterinary Reference Sources',
    secChat: '08. Interactive Follow-Up Q&A Notes',
    patientName: 'Patient Name',
    breedMix: 'Breed / Mix',
    ageWeightSex: 'Age / Weight / Sex',
    allergies: 'Known Allergies',
    medications: 'Current Medications',
    primaryVet: 'Primary Vet Clinic',
    ownerNotes: 'Owner Symptom Notes',
    howFeels: 'How Your Dog Appears to Feel',
    illness: 'Potential Illness Indicators',
    clarity: 'Submitted Photo Clarity',
    visualCues: 'Visual Cues',
    limitations: 'Diagnostic Limitations',
    doRec: 'Do',
    avoidRec: 'Avoid',
    questionsRec: 'Questions for the Veterinarian',
    disclaimer:
      'Clinical Notice: This CaninePulse summary organizes owner observations and visual triage cues alongside veterinarian-reviewed reference literature. It is an informational preparation aid for your veterinarian and does not constitute a definitive medical diagnosis or replace a physical DVM examination.',
  },
};

const ES: Translations = {
  nav: {
    photo: 'Evaluar Foto',
    emergency: 'Emergencia',
    trends: 'Tendencias',
    math: 'Matemáticas',
    records: 'Perfiles',
    mobilePhoto: 'Foto',
    mobileEmergency: 'Urgencias',
    mobileTrends: 'Tendencias',
    mobileMath: 'Mates',
    mobileRecords: 'Perfiles',
    signIn: 'Iniciar Sesión',
    myProfile: 'Mi Perfil',
    languageLabel: 'Idioma',
  },
  footer:
    'CaninePulse · Triaje canino por foto e historial médico respaldado por fuentes veterinarias. No sustituye un examen presencial con un médico veterinario.',
  pwa: {
    installApp: 'Instalar App',
    installIOS: 'Instalar en iOS',
    modalTitle: 'Instalar CaninePulse en tu Dispositivo',
    modalDesc:
      'Accede al triaje con cámara, protocolos de emergencia y registros médicos desde tu pantalla de inicio o escritorio.',
    gotIt: 'Entendido',
    offline: 'Modo sin conexión — los registros en caché siguen disponibles; el análisis por IA requiere internet.',
  },
  photo: {
    kicker: 'Triaje Veterinario Canino por Foto · Fuentes Médicas Verificadas',
    heroTitle: 'Entiende cómo se siente tu perro desde cualquier foto — nítida o con poca luz.',
    heroBody:
      'Toma o sube una foto de tu perro. CaninePulse mejora imágenes oscuras o borrosas, evalúa postura e indicadores visibles de enfermedad sin inventar datos clínicos, ofrece guía de emergencia inmediata y genera un PDF listo para tu veterinario.',
    takePhoto: 'Tomar Foto del Perro',
    uploadPhoto: 'Subir Foto',
    trySample: 'Probar con Ejemplo',
    samplePromptNote: 'Descansando tranquilo sobre la alfombra; revisando comodidad y estado de alerta general.',
    feat1Title: 'Recuperación de Fotos de Baja Calidad',
    feat1Desc: 'Ajusta automáticamente luz tenue y nitidez antes de la evaluación.',
    feat2Title: 'Fuentes Veterinarias Verificadas',
    feat2Desc: 'Citas en vivo de Manual Merck Veterinario, AVMA, Cornell, VCA y ASPCA.',
    feat3Title: 'PDF para Veterinario y Tendencias',
    feat3Desc: 'Exporta reportes clínicos en PDF y registra su evolución a largo plazo.',
    submittedTitle: 'Foto del Perro Enviada',
    brightness: 'Brillo',
    autoEnhanced: 'Mejorada automáticamente',
    goodClarity: 'Buena claridad',
    change: 'Cambiar',
    lowLightBanner: 'Se detectó poca luz o enfoque suave. Ambas versiones se envían a la IA.',
    enhanced: 'Mejorada',
    original: 'Original',
    dogDetailsTitle: 'Datos del Perro y Síntomas',
    selectSavedDog: 'Seleccionar Perfil de Perro Guardado',
    dogName: 'Nombre del Perro',
    breed: 'Raza',
    ageYears: 'Edad (años)',
    weightKg: 'Peso (kg)',
    symptomsLabel: '¿Qué has notado? (conducta, apetito, duración)',
    symptomsPlaceholder:
      'Describe energía, si come o bebe agua, cojera, vómitos, rascado o cuándo empezaron los síntomas...',
    redFlagsPrompt: 'Marca cualquier señal de alarma urgente presente ahora:',
    redFlags: [
      'Encías pálidas, blancas o azuladas',
      'Respiración agitada o con la boca abierta en reposo',
      'Abdomen hinchado y duro o arcadas sin vomitar',
      'Convulsiones, desmayo o incapacidad para ponerse de pie',
      'Posible ingestión de toxinas, chocolate, xilitol o medicamentos',
      'Sangrado activo o trauma grave',
    ],
    analyzeBtn: 'Analizar Foto del Perro',
    analyzingBtn: 'Consultando Fuentes Veterinarias Verificadas...',
    readyTitle: 'Listo para Evaluación Canina Fundamentada',
    readyBody:
      'Agrega notas de síntomas o señales de alarma a la izquierda y presiona Analizar Foto del Perro para evaluar cómo se siente, posibles indicadores de enfermedad, fuentes verificadas y generar el PDF para tu veterinario.',
    evaluatingTitle: 'Evaluando señales visuales y consultando literatura veterinaria verificada...',
    downloadPdf: 'Descargar PDF Vet',
    saveRecord: 'Guardar en Historial',
    savedRecord: 'Guardado en Historial',
    createProfilePrompt: 'Crear Perfil de Perro',
    immediateStepsTitle: 'Pasos Inmediatos de Estabilización de Emergencia',
    find24hVet: 'Buscar Veterinaria de Urgencias 24h Cerca',
    howFeelsTitle: 'Cómo Parece Sentirse tu Perro',
    illnessTitle: 'Posibles Indicadores de Enfermedad y Contexto Clínico',
    visualObsTitle: 'Observaciones Visuales Directas',
    limitationsTitle: 'Lo que una Foto No Puede Confirmar',
    photoQualityLabel: 'Evaluación de Calidad de Foto:',
    doTitle: 'Recomendaciones Prácticas (Qué Hacer)',
    avoidTitle: 'Qué Evitar',
    vetQuestionsTitle: 'Preguntas para Compartir con tu Veterinario',
    sourcesTitle: 'Fuentes Veterinarias Verificadas',
    verifiedAuthority: 'Autoridad Veterinaria Verificada',
    noSourcesNote: 'Guía veterinaria general aplicada. Consulta siempre a un médico veterinario titulado.',
    cameraTitle: 'Encuadra a tu Perro Claramente (La Luz Natural Ayuda)',
    cameraHint: 'Mantén tranquilo a tu perro; las fotos oscuras se mejoran automáticamente.',
    captureBtn: 'Capturar Foto',
    manualPdfBtn: 'Descargar PDF con Foto y Notas (Sin IA)',
    manualSummaryNote: 'Resumen de foto y síntomas registrados por el tutor para consulta veterinaria (no se ejecutó análisis con IA).',
    manualNoAiLimitation: 'El análisis con IA no estuvo disponible; un médico veterinario debe revisar directamente la foto y estas notas.',
    openEmergencyBtn: 'Ir a Guía de Emergencia',
    trustedResourcesTitle: 'Portales Veterinarios Verificados (Acceso Directo)',
    chatTitle: 'Asistente Veterinario Interactivo',
    chatSub: 'Haz preguntas sobre tu perro, cuidados seguros en casa, señales de alerta o qué preguntarle al veterinario.',
    chatPlaceholder: 'Pregunta sobre apetito, hidratación, dolor o próximos pasos...',
    chatSendBtn: 'Preguntar',
    chatThinking: 'Consultando guía veterinaria...',
    chatClear: 'Limpiar chat',
    chatEmergencyWarn: 'Se mencionaron signos de alarma — abre la Guía de Emergencia o acude a urgencias veterinarias.',
    chatStarterWithPhoto: [
      '¿Qué señales debo vigilar en las próximas 12 horas?',
      '¿Es seguro darle agua o comida en este momento?',
      '¿Cómo saber si necesita ir al veterinario hoy mismo?',
    ],
    chatStarterGeneral: [
      '¿Cómo reviso de forma segura las encías e hidratación de mi perro?',
      '¿Qué señales indican que mi perro tiene dolor aunque no se queje?',
      '¿Cuándo el vómito o decaimiento requiere urgencias veterinarias?',
    ],
    triage: {
      routineLabel: 'Bienestar de Rutina',
      routineSummary: 'Las señales visuales lucen tranquilas y cómodas. Continúa la observación normal.',
      monitorLabel: 'Observar de Cerca',
      monitorSummary:
        'Se nota molestia leve o signos sutiles. Observa durante 12–24 horas y consulta si persiste.',
      urgentLabel: 'Consulta Veterinaria Urgente',
      urgentSummary: 'Las señales sugieren evaluación veterinaria pronta hoy o dentro de 24 horas.',
      emergencyLabel: 'Atención Veterinaria de Emergencia Ahora',
      emergencySummary:
        'Posible emergencia crítica. Inicia estabilización y contacta una clínica de urgencias de inmediato.',
    },
  },
  emergency: {
    kicker: 'Triaje de Emergencia Canina Inmediata',
    title: 'Guía de estabilización mientras contactas a un veterinario de urgencias.',
    body: 'Si tu perro tiene dificultad para respirar, convulsiona, sangra abundantemente o tiene el abdomen duro e hinchado, inicia el traslado al hospital veterinario 24 horas más cercano de inmediato y llama en camino.',
    find24hVet: 'Buscar Veterinaria 24h',
    callPrimaryVet: 'Llamar a Veterinario',
    selectTitle: 'Selecciona Síntomas Urgentes o Exposición',
    activePatient: 'Paciente activo:',
    selectSub: 'Marca los signos que coincidan para recibir pasos de estabilización verificados.',
    signs: [
      'Encías pálidas, blancas, azules o grises',
      'Dificultad para respirar, asfixia o jadeo intenso en reposo',
      'Abdomen inflamado y tenso con intentos fallidos de vomitar (torsión gástrica)',
      'Convulsión activa, colapso o falta de respuesta',
      'Ingirió chocolate, xilitol, uvas/pasas, cebolla o veneno para ratas',
      'Sangrado abundante, herida profunda o atropellamiento',
      'Vómitos o diarrea repetidos con debilidad extrema',
      'Incapacidad repentina para caminar o llanto de dolor agudo',
    ],
    detailsLabel: 'Sustancia exacta, cantidad o tiempo transcurrido (ej. "comió 2 chicles sin azúcar hace 20 min")',
    detailsPlaceholder: 'Incluye hora aproximada, sustancia ingerida, ritmo respiratorio o detalles del golpe...',
    getGuidanceBtn: 'Obtener Guía de Emergencia Inmediata',
    loadingGuidanceBtn: 'Cargando Protocolo de Emergencia Verificado...',
    emptyTitle: 'Protocolo Inmediato de Estabilización Verificado',
    emptyBody:
      'Selecciona signos críticos o describe el incidente a la izquierda para obtener primeros auxilios verificados contra ASPCA, AVMA y Manual Merck Veterinario.',
    loadingTitle: 'Obteniendo protocolo veterinario de estabilización de emergencia...',
    immediateER: 'Traslado Inmediato a Urgencias Recomendado',
    urgentSameDay: 'Evaluación Veterinaria Urgente el Mismo Día',
    pdfBtn: 'PDF de Emergencia',
    doNowTitle: 'Qué Hacer Ahora Mismo',
    avoidTitle: 'Errores Críticos que Debes Evitar',
    tellVetTitle: 'Qué Informar por Teléfono al Veterinario de Urgencias',
    poisonNoteLabel: 'Nota de Toxicología y Traslado:',
    sourcesTitle: 'Fuentes Veterinarias de Emergencia Verificadas',
  },
  trends: {
    signInTitle: 'Seguimiento de Tendencias de Salud a Largo Plazo',
    signInBody:
      'Inicia sesión con Google para registrar comodidad, energía, apetito, hidratación y peso durante semanas y meses, e incluir gráficas en tus reportes PDF veterinarios.',
    signInBtn: 'Iniciar Sesión con Google',
    noDogTitle: 'Agrega Primero el Perfil de tu Perro',
    noDogBody:
      'Crea un perfil en Perfiles para organizar las tendencias de salud a largo plazo de cada perro.',
    createDogBtn: 'Crear Perfil de Perro',
    patientLabel: 'Paciente Canino',
    horizonLabel: 'Periodo',
    exportPdfBtn: 'Exportar PDF de Tendencias',
    declineTitle: 'Descenso Sostenido de Bienestar Detectado',
    avgComfort: 'Comodidad Promedio',
    avgEnergy: 'Energía Promedio',
    avgAppetite: 'Apetito Promedio',
    latestWeight: 'Último Peso Registrado',
    chartTitle: 'Trayectoria de Comodidad, Energía y Apetito',
    chartSub: '1 = malestar grave / rechazo · 10 = línea base normal y cómoda',
    comfort: 'Comodidad',
    energy: 'Energía',
    appetite: 'Apetito',
    noLogs:
      'Aún no hay registros en este periodo. Guarda un chequeo diario a la derecha o guarda una evaluación por foto.',
    historyTitle: 'Historial de Chequeos y Evaluaciones',
    colDate: 'Fecha',
    colHydration: 'Hidratación',
    colNotes: 'Notas',
    colAction: 'Acción',
    checkinTitle: 'Registrar Chequeo Diario',
    checkinSub: 'Registra comodidad y apetito diarios para detectar cambios graduales a tiempo.',
    dateLabel: 'Fecha',
    weightLabel: 'Peso (kg)',
    hydrationLabel: 'Hidratación',
    hydrationNormal: 'Toma agua normal',
    hydrationReduced: 'Toma menos agua de lo normal',
    hydrationExcessive: 'Toma agua en exceso',
    hydrationUnknown: 'No estoy seguro',
    symptomsLabel: 'Síntomas u Observación',
    notesLabel: 'Notas Adicionales',
    saveCheckinBtn: 'Guardar Chequeo Diario',
    savedCheckinMsg: 'Registro diario guardado en el historial de tendencias.',
  },
  records: {
    signInTitle: 'Perfiles Seguros y Registros Médicos de Mascotas',
    signInBody:
      'Inicia sesión con Google para crear perfiles privados de tus perros, guardar evaluaciones por foto, seguir tendencias de salud y consultar el historial desde web o app instalada.',
    signInBtn: 'Iniciar Sesión con Google',
    signOut: 'Cerrar Sesión',
    preferredClinic: 'Clínica Veterinaria Preferida',
    clinicPhone: 'Teléfono de Clínica',
    saveClinic: 'Guardar Clínica',
    saving: 'Guardando...',
    patientsTitle: 'Perfiles de Pacientes Caninos',
    patientsSub: 'Mantén raza, peso, alergias y medicamentos vinculados a cada evaluación y reporte PDF.',
    addDogBtn: 'Agregar Perro',
    newDogTitle: 'Nuevo Perfil de Perro',
    editDogTitle: 'Actualizar Perfil de Perro',
    nameLabel: 'Nombre del Perro *',
    breedLabel: 'Raza / Mestizo *',
    ageLabel: 'Edad (Años) *',
    weightLabel: 'Peso (kg) *',
    sexLabel: 'Sexo',
    male: 'Macho',
    female: 'Hembra',
    unknown: 'Desconocido',
    neuteredLabel: 'Esterilizado / Castrado',
    microchipLabel: 'ID de Microchip',
    vetClinicLabel: 'Nombre de Clínica Vet',
    vetPhoneLabel: 'Teléfono de Clínica Vet',
    allergiesLabel: 'Alergias',
    medicationsLabel: 'Medicamentos Actuales',
    notesLabel: 'Notas Médicas Base',
    cancel: 'Cancelar',
    saveChanges: 'Guardar Cambios',
    createProfile: 'Crear Perfil',
    noDogsYet: 'Aún no hay perros agregados. Haz clic en Agregar Perro para guardar su perfil médico.',
    activeSelected: 'Paciente Activo Seleccionado',
    setActive: 'Elegir como Paciente Activo',
    savedAssessmentsTitle: 'Evaluaciones por Foto Guardadas',
    savedAssessmentsSub: 'Vuelve a descargar reportes PDF para tu veterinario o actualiza tus notas de seguimiento.',
    noAssessmentsYet: 'Aún no hay evaluaciones guardadas. Analiza una foto en Evaluar Foto y haz clic en Guardar en Historial.',
    vetPdfBtn: 'PDF Vet',
    ownerNotesLabel: 'Notas del tutor:',
    editNote: 'Editar Nota',
    saveNote: 'Guardar Nota',
  },
  math: {
    kicker: 'Semillero de Matemáticas · Biomatemática y Modelado Canino',
    title: 'Modelos matemáticos aplicados a la salud canina y recuperación de imágenes.',
    body: 'Explora las ecuaciones reales de alometría metabólica, envejecimiento logarítmico, regresión lineal por mínimos cuadrados y procesamiento digital de imágenes conectadas al perfil de tu perro.',
    syncedWithDog: 'Sincronizado con el paciente activo:',
    customMode: 'Simulación interactiva (ajusta los parámetros libremente o selecciona un perro guardado)',
    sec1Title: '01. Escalamiento Alométrico de Energía e Hidratación (Ley de Kleiber)',
    sec1Sub: 'El requerimiento energético crece de forma sublineal con la masa corporal elevada a la potencia 0.75.',
    weightLabel: 'Masa Corporal W (kg)',
    factorLabel: 'Factor Fisiológico de Actividad (k)',
    factors: [
      { id: 'weight_loss', label: 'Control de peso / Baja actividad (k = 1.0)', k: 1.0 },
      { id: 'senior', label: 'Senior / Actividad moderada (k = 1.4)', k: 1.4 },
      { id: 'neutered', label: 'Adulto esterilizado (k = 1.6)', k: 1.6 },
      { id: 'intact', label: 'Adulto entero (k = 1.8)', k: 1.8 },
      { id: 'active', label: 'Alta actividad / Cachorro (k = 2.4)', k: 2.4 },
    ],
    rerLabel: 'Energía en Reposo (RER)',
    merLabel: 'Mantenimiento Diario (MER)',
    hydrationLabel: 'Rango Hídrico Diario',
    sublinearNote: 'Observa cómo la curva potencial se curva por debajo de la recta lineal: los perros grandes consumen menos kcal por cada kg.',
    allometricLegendPower: 'RER = 70 · W^0.75',
    allometricLegendLinear: 'Referencia lineal (70 · W)',
    sec2Title: '02. Modelo Logarítmico Epigenético de Edad Canina',
    sec2Sub: 'Basado en relojes de metilación del ADN (Wang et al., 2020), el envejecimiento canino sigue una función logarítmica natural.',
    ageLabel: 'Edad Cronológica del Perro t (años)',
    epiResultLabel: 'Equivalente Humano Epigenético',
    linearMythLabel: 'Mito Lineal Antiguo (7 · t)',
    yearsUnit: 'años',
    epiLegendLog: '16 · ln(t) + 31',
    epiLegendLinear: '7 · t (lineal)',
    sec3Title: '03. Regresión Lineal por Mínimos Cuadrados en Tendencias de Salud',
    sec3Sub: 'Calcula media, desviación estándar muestral, pendiente m y R² para detectar descensos graduales de bienestar.',
    usingRealLogs: 'Calculando con los chequeos reales en Firestore de',
    usingSampleLogs: 'Usando serie de ejemplo de 7 días (inicia sesión y guarda chequeos para usar los datos reales de tu perro).',
    metricLabel: 'Variable Analizada y',
    meanLabel: 'Media (ȳ)',
    stdDevLabel: 'Desv. Estándar (s)',
    slopeLabel: 'Pendiente (m / día)',
    r2Label: 'Ajuste (R²)',
    equationLabel: 'Recta de Regresión',
    trendImproving: 'Pendiente positiva: tendencia de recuperación.',
    trendStable: 'Pendiente cercana a cero: línea base estable.',
    trendDeclining: 'Pendiente negativa: descenso gradual detectado — vigilar de cerca.',
    sec4Title: '04. Matemática de Luminancia, Corrección Gamma y Laplaciano en Fotos',
    sec4Sub: 'Las ecuaciones exactas por píxel que CaninePulse ejecuta en Canvas para rescatar fotos oscuras o borrosas.',
    redLabel: 'Rojo (R)',
    greenLabel: 'Verde (G)',
    blueLabel: 'Azul (B)',
    gammaLabel: 'Exponente Gamma (γ)',
    luminanceOut: 'Luminancia Perceptual L',
    gammaOut: 'Salida Transformada Gamma',
    laplacianExplain: 'La nitidez se mide con el operador Laplaciano discreto 2D: ∇²I = I(x-1,y) + I(x+1,y) + I(x,y-1) + I(x,y+1) - 4·I(x,y).',
  },
  pdf: {
    title: 'CaninePulse Resumen de Consulta Veterinaria',
    generated: 'Generado',
    owner: 'Tutor',
    priorityPrefix: 'PRIORIDAD DE TRIAJE',
    sec1: '01. Perfil del Paciente Canino',
    sec2: '02. Resumen de Comodidad y Evaluación Clínica',
    sec3: '03. Observaciones Visuales vs. Alcance del Examen Presencial',
    sec4: '04. Estabilización Inmediata y Señales de Alarma',
    sec5: '05. Recomendaciones Prácticas de Cuidado',
    sec6: '06. Tendencia de Salud Reciente (Escala 1-10)',
    sec7: '07. Fuentes Veterinarias Verificadas',
    secChat: '08. Preguntas y Respuestas de Seguimiento',
    patientName: 'Nombre del Paciente',
    breedMix: 'Raza / Mestizo',
    ageWeightSex: 'Edad / Peso / Sexo',
    allergies: 'Alergias Conocidas',
    medications: 'Medicamentos Actuales',
    primaryVet: 'Clínica Veterinaria',
    ownerNotes: 'Notas del Tutor',
    howFeels: 'Cómo Parece Sentirse el Perro',
    illness: 'Posibles Indicadores de Enfermedad',
    clarity: 'Claridad de la Foto Enviada',
    visualCues: 'Observaciones Visuales',
    limitations: 'Limitaciones Diagnósticas',
    doRec: 'Qué Hacer',
    avoidRec: 'Qué Evitar',
    questionsRec: 'Preguntas para el Veterinario',
    disclaimer:
      'Aviso Clínico: Este resumen de CaninePulse organiza las observaciones del tutor y señales visuales junto con literatura veterinaria revisada por profesionales. Es una guía informativa para tu veterinario y no constituye un diagnóstico médico definitivo ni reemplaza una consulta presencial.',
  },
};

const PT: Translations = {
  ...EN,
  nav: {
    photo: 'Avaliar Foto',
    emergency: 'Emergência',
    trends: 'Tendências',
    math: 'Matemática',
    records: 'Perfis',
    mobilePhoto: 'Foto',
    mobileEmergency: 'Urgência',
    mobileTrends: 'Tendências',
    mobileMath: 'Mat.',
    mobileRecords: 'Perfis',
    signIn: 'Entrar',
    myProfile: 'Meu Perfil',
    languageLabel: 'Idioma',
  },
  footer:
    'CaninePulse · Triagem canina por foto e histórico médico com fontes veterinárias verificadas. Não substitui exame presencial por médico veterinário.',
  pwa: {
    ...EN.pwa,
    installApp: 'Instalar App',
    installIOS: 'Instalar no iOS',
    modalTitle: 'Instalar CaninePulse no Seu Dispositivo',
    gotIt: 'Entendi',
    offline: 'Modo offline — registros em cache disponíveis; análise por IA requer conexão.',
  },
  photo: {
    ...EN.photo,
    kicker: 'Triagem Veterinária Canina por Foto · Fontes Licenciadas Verificadas',
    heroTitle: 'Entenda como seu cão se sente a partir de qualquer foto — nítida ou escura.',
    heroBody:
      'Tire ou envie uma foto do seu cão. O CaninePulse aprimora imagens com pouca luz ou desfocadas, avalia sinais de conforto e possíveis doenças sem inventar fatos clínicos, oferece orientação imediata de emergência e gera um PDF para o veterinário.',
    takePhoto: 'Tirar Foto do Cão',
    uploadPhoto: 'Enviar Foto',
    trySample: 'Testar Exemplo',
    analyzeBtn: 'Analisar Foto do Cão',
    analyzingBtn: 'Consultando Fontes Veterinárias...',
    downloadPdf: 'Baixar PDF Vet',
    saveRecord: 'Salvar no Histórico',
    savedRecord: 'Salvo no Histórico',
    howFeelsTitle: 'Como Seu Cão Parece Se Sentir',
    illnessTitle: 'Possíveis Indicadores de Doença',
    visualObsTitle: 'Observações Visuais Diretas',
    limitationsTitle: 'O que uma Foto Não Confirma',
    doTitle: 'Recomendações Práticas (Fazer)',
    avoidTitle: 'O que Evitar',
    vetQuestionsTitle: 'Perguntas para Seu Veterinário',
    sourcesTitle: 'Fontes Veterinárias Verificadas',
  },
  emergency: {
    ...EN.emergency,
    kicker: 'Triagem de Emergência Canina Imediata',
    title: 'Orientação de estabilização enquanto você contata um veterinário 24h.',
    find24hVet: 'Buscar Veterinário 24h',
    getGuidanceBtn: 'Obter Orientação de Emergência',
    doNowTitle: 'Faça Isto Agora',
    avoidTitle: 'Erros Críticos a Evitar',
    tellVetTitle: 'O que Informar ao Veterinário por Telefone',
  },
};

const FR: Translations = {
  ...EN,
  nav: {
    photo: 'Analyse Photo',
    emergency: 'Urgence',
    trends: 'Tendances',
    math: 'Maths',
    records: 'Profils',
    mobilePhoto: 'Photo',
    mobileEmergency: 'Urgence',
    mobileTrends: 'Suivi',
    mobileMath: 'Maths',
    mobileRecords: 'Profils',
    signIn: 'Connexion',
    myProfile: 'Mon Profil',
    languageLabel: 'Langue',
  },
  footer:
    'CaninePulse · Triage canin par photo et dossiers de santé basés sur des sources vétérinaires vérifiées. Ne remplace pas un examen vétérinaire.',
  pwa: {
    ...EN.pwa,
    installApp: "Installer l'App",
    installIOS: 'Installer sur iOS',
    modalTitle: 'Installer CaninePulse sur votre appareil',
    gotIt: 'Compris',
    offline: 'Mode hors ligne — dossiers en cache disponibles ; l’IA photo nécessite une connexion.',
  },
  photo: {
    ...EN.photo,
    kicker: 'Triage Vétérinaire Canin par Photo · Sources Vétérinaires Vérifiées',
    heroTitle: 'Comprenez comment se sent votre chien à partir de n’importe quelle photo.',
    heroBody:
      'Prenez ou importez une photo de votre chien. CaninePulse améliore les clichés sombres ou flous, évalue le confort et les signes possibles de maladie sans rien inventer, fournit des gestes d’urgence immédiats et génère un PDF pour votre vétérinaire.',
    takePhoto: 'Prendre une Photo',
    uploadPhoto: 'Importer une Photo',
    trySample: 'Essayer un Exemple',
    analyzeBtn: 'Analyser la Photo',
    analyzingBtn: 'Consultation des Sources Vétérinaires...',
    downloadPdf: 'Télécharger PDF Vétérinaire',
    saveRecord: 'Enregistrer',
    savedRecord: 'Enregistré',
    howFeelsTitle: 'Comment Votre Chien Semble Se Sentir',
    illnessTitle: 'Indicateurs Possibles de Maladie',
    visualObsTitle: 'Observations Visuelles Directes',
    limitationsTitle: 'Ce qu’une Photo Ne Peut Confirmer',
    doTitle: 'Actions Recommandées',
    avoidTitle: 'À Éviter',
    vetQuestionsTitle: 'Questions pour Votre Vétérinaire',
    sourcesTitle: 'Sources Vétérinaires Vérifiées',
  },
};

const DE: Translations = {
  ...EN,
  nav: {
    photo: 'Foto-Check',
    emergency: 'Notfall',
    trends: 'Verlauf',
    math: 'Mathematik',
    records: 'Hundeprofile',
    mobilePhoto: 'Foto',
    mobileEmergency: 'Notfall',
    mobileTrends: 'Verlauf',
    mobileMath: 'Mathe',
    mobileRecords: 'Profile',
    signIn: 'Anmelden',
    myProfile: 'Mein Profil',
    languageLabel: 'Sprache',
  },
  pwa: {
    ...EN.pwa,
    installApp: 'App Installieren',
    installIOS: 'Auf iOS installieren',
    gotIt: 'Verstanden',
  },
  photo: {
    ...EN.photo,
    heroTitle: 'Verstehen Sie, wie sich Ihr Hund fühlt — aus jedem Foto, auch bei schwachem Licht.',
    takePhoto: 'Hundefoto aufnehmen',
    uploadPhoto: 'Foto hochladen',
    trySample: 'Beispiel testen',
    analyzeBtn: 'Hundefoto analysieren',
    downloadPdf: 'Tierarzt-PDF laden',
    saveRecord: 'Speichern',
    savedRecord: 'Gespeichert',
  },
};

const IT: Translations = {
  ...EN,
  nav: {
    photo: 'Controllo Foto',
    emergency: 'Emergenza',
    trends: 'Andamento',
    math: 'Matematica',
    records: 'Profili',
    mobilePhoto: 'Foto',
    mobileEmergency: 'Urgenze',
    mobileTrends: 'Andamento',
    mobileMath: 'Mate',
    mobileRecords: 'Profili',
    signIn: 'Accedi',
    myProfile: 'Profilo',
    languageLabel: 'Lingua',
  },
  pwa: {
    ...EN.pwa,
    installApp: 'Installa App',
    installIOS: 'Installa su iOS',
    gotIt: 'Capito',
  },
  photo: {
    ...EN.photo,
    heroTitle: 'Capisci come si sente il tuo cane da qualsiasi foto — anche con poca luce.',
    takePhoto: 'Scatta Foto al Cane',
    uploadPhoto: 'Carica Foto',
    trySample: 'Prova Esempio',
    analyzeBtn: 'Analizza Foto del Cane',
    downloadPdf: 'Scarica PDF Vet',
    saveRecord: 'Salva in Archivio',
    savedRecord: 'Salvato',
  },
};

const DICTIONARIES: Record<AppLanguage, Translations> = {
  en: EN,
  es: ES,
  pt: PT,
  fr: FR,
  de: DE,
  it: IT,
};

export function getTranslations(lang: AppLanguage): Translations {
  return DICTIONARIES[lang] || EN;
}
