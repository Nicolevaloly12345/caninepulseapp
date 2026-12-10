import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileDown,
  ImagePlus,
  Info,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DogAnalysisResult,
  DogProfile,
  HealthLog,
  TriageLevel,
  VetChatMessage,
} from '../types/canine';
import {
  fileToDataUrl,
  processDogImageFromDataUrl,
  urlToDataUrl,
  type ProcessedDogImage,
} from '../utils/imageEnhancer';
import { generateVetPdfReport } from '../utils/pdfReport';
import { saveHealthAssessmentAndLog, signInWithGoogle } from '../firebase';
import { getTranslations, type AppLanguage } from '../i18n';
import { VetInteractiveChat } from './VetInteractiveChat';

const HERO_DOG_IMAGE = '/src/assets/images/hero_vet_dog_1795110779934.jpg';
const SAMPLE_BEAGLE_IMAGE = '/src/assets/images/sample_dog_check_1795110780061.jpg';

interface PhotoTriageWorkspaceProps {
  user: User | null;
  dogs: DogProfile[];
  selectedDogId: string;
  onSelectDogId: (id: string) => void;
  recentLogsForDog: HealthLog[];
  onNavigateTab: (tab: 'photo' | 'emergency' | 'trends' | 'records') => void;
  language: AppLanguage;
  installSlot?: React.ReactNode;
  languageSlot?: React.ReactNode;
}

export const PhotoTriageWorkspace: React.FC<PhotoTriageWorkspaceProps> = ({
  user,
  dogs,
  selectedDogId,
  onSelectDogId,
  recentLogsForDog,
  onNavigateTab,
  language,
  installSlot,
  languageSlot,
}) => {
  const t = getTranslations(language);

  const triageMeta: Record<
    TriageLevel,
    { label: string; summary: string; borderClass: string; bgClass: string; textClass: string }
  > = {
    routine: {
      label: t.photo.triage.routineLabel,
      summary: t.photo.triage.routineSummary,
      borderClass: 'border-teal-200',
      bgClass: 'bg-teal-50/70',
      textClass: 'text-teal-900',
    },
    monitor: {
      label: t.photo.triage.monitorLabel,
      summary: t.photo.triage.monitorSummary,
      borderClass: 'border-amber-200',
      bgClass: 'bg-amber-50/80',
      textClass: 'text-amber-950',
    },
    urgent_vet: {
      label: t.photo.triage.urgentLabel,
      summary: t.photo.triage.urgentSummary,
      borderClass: 'border-orange-300',
      bgClass: 'bg-orange-50/80',
      textClass: 'text-orange-950',
    },
    emergency_now: {
      label: t.photo.triage.emergencyLabel,
      summary: t.photo.triage.emergencySummary,
      borderClass: 'border-rose-300',
      bgClass: 'bg-rose-50',
      textClass: 'text-rose-950',
    },
  };

  const [processedImage, setProcessedImage] = useState<ProcessedDogImage | null>(null);
  const [viewEnhanced, setViewEnhanced] = useState(true);
  const [ownerSymptoms, setOwnerSymptoms] = useState('');
  const [checkedRedFlags, setCheckedRedFlags] = useState<string[]>([]);
  const [guestDogName, setGuestDogName] = useState('');
  const [guestDogBreed, setGuestDogBreed] = useState('');
  const [guestDogAge, setGuestDogAge] = useState('');
  const [guestDogWeight, setGuestDogWeight] = useState('');

  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DogAnalysisResult | null>(null);
  const [isSavingRecord, setIsSavingRecord] = useState(false);
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<VetChatMessage[]>([]);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedDog = dogs.find((d) => d.id === selectedDogId) || null;

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  const openLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live camera access is unavailable in this browser. Please upload a photo.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Camera permission was denied or no camera was found.');
    }
  };

  const captureFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopCamera();
    await loadDataUrlIntoWorkspace(dataUrl);
  };

  const loadDataUrlIntoWorkspace = async (dataUrl: string) => {
    setIsProcessingImage(true);
    setAnalysisError(null);
    setAnalysis(null);
    setSavedRecordId(null);
    setSaveFeedback(null);
    setChatMessages([]);
    try {
      const processed = await processDogImageFromDataUrl(dataUrl);
      setProcessedImage(processed);
      setViewEnhanced(processed.metrics.wasEnhanced);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to read image.');
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      await loadDataUrlIntoWorkspace(dataUrl);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to load selected file.');
    }
  };

  const handleLoadSampleDog = async () => {
    try {
      const dataUrl = await urlToDataUrl(SAMPLE_BEAGLE_IMAGE);
      setOwnerSymptoms(t.photo.samplePromptNote);
      await loadDataUrlIntoWorkspace(dataUrl);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to load sample dog photo.');
    }
  };

  const toggleRedFlag = (flag: string) => {
    setCheckedRedFlags((prev) =>
      prev.includes(flag) ? prev.filter((item) => item !== flag) : [...prev, flag]
    );
  };

  const activeDogContext = selectedDog
    ? {
        name: selectedDog.name,
        breed: selectedDog.breed,
        ageYears: selectedDog.ageYears,
        weightKg: selectedDog.weightKg,
        sex: selectedDog.sex,
        allergies: selectedDog.allergies,
        medications: selectedDog.medications,
        vetClinicName: selectedDog.vetClinicName,
        vetClinicPhone: selectedDog.vetClinicPhone,
      }
    : {
        name: guestDogName.trim() || undefined,
        breed: guestDogBreed.trim() || undefined,
        ageYears: guestDogAge ? Number(guestDogAge) : undefined,
        weightKg: guestDogWeight ? Number(guestDogWeight) : undefined,
      };

  const handleRunAnalysis = async () => {
    if (!processedImage) return;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setSavedRecordId(null);
    setSaveFeedback(null);

    try {
      const response = await fetch('/api/analyze-dog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: processedImage.originalBase64,
          mimeType: processedImage.originalMimeType,
          enhancedImageBase64: processedImage.enhancedBase64,
          imageMetrics: processedImage.metrics,
          dogProfile: activeDogContext,
          ownerSymptoms,
          emergencyChecklist: checkedRedFlags,
          language,
        }),
      });

      const rawText = await response.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const isProxyAuthBlock = response.status === 401 || response.status === 403;
        throw new Error(
          isProxyAuthBlock
            ? `La sesión o cookies de la vista previa bloquearon la petición (HTTP ${response.status}). Recarga la página o abre la app en una pestaña nueva con el botón superior de vista previa.`
            : `El servidor devolvió una respuesta inesperada (HTTP ${response.status}). Intenta de nuevo en unos segundos.`
        );
      }
      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : `Error HTTP ${response.status}`);
      }
      setAnalysis(data as unknown as DogAnalysisResult);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze photo.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToMedicalRecord = async () => {
    if (!analysis || !processedImage) return;
    setSaveFeedback(null);
    setIsSavingRecord(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
      }
      if (!selectedDog) {
        setSaveFeedback(t.records.noDogsYet);
        setIsSavingRecord(false);
        return;
      }

      const { assessmentId } = await saveHealthAssessmentAndLog({
        ownerId: currentUser.uid,
        dog: selectedDog,
        analysis,
        ownerNotes: ownerSymptoms,
        imageThumbnailDataUrl: processedImage.thumbnailDataUrl,
      });

      setSavedRecordId(assessmentId);
      setSaveFeedback(`${t.photo.savedRecord} (${selectedDog.name})`);
    } catch (err) {
      setSaveFeedback(err instanceof Error ? err.message : 'Could not save assessment.');
    } finally {
      setIsSavingRecord(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!analysis) return;
    generateVetPdfReport({
      analysis,
      dog: activeDogContext,
      ownerName: user?.displayName || undefined,
      ownerNotes: ownerSymptoms,
      imageThumbnailDataUrl: processedImage?.thumbnailDataUrl,
      recentLogs: selectedDog ? recentLogsForDog : [],
      chatHistory: chatMessages,
      language,
    });
  };

  const handleDownloadManualPdf = () => {
    if (!processedImage) return;
    const hasRedFlags = checkedRedFlags.length > 0;
    generateVetPdfReport({
      analysis: {
        isDogDetected: true,
        triageLevel: hasRedFlags ? 'emergency_now' : 'monitor',
        howDogFeels: t.photo.manualSummaryNote,
        illnessPossibilities:
          ownerSymptoms.trim() || t.photo.manualNoAiLimitation,
        visualObservations: hasRedFlags
          ? checkedRedFlags
          : [
              `${processedImage.metrics.width}x${processedImage.metrics.height}px (${
                processedImage.metrics.wasEnhanced ? t.photo.autoEnhanced : t.photo.goodClarity
              })`,
            ],
        limitationsFromPhoto: [t.photo.manualNoAiLimitation],
        imageQualityStatus: processedImage.metrics.wasEnhanced ? 'moderate' : 'clear',
        imageQualityNotes: `${t.photo.brightness} ${Math.round(processedImage.metrics.brightness)}/255`,
        actionableDo: [],
        actionableAvoid: [],
        vetQuestions: [],
        emergencySteps: hasRedFlags ? checkedRedFlags : [],
        suggestedComfortScore: 5,
        suggestedEnergyScore: 5,
        suggestedAppetiteScore: 5,
        verifiedSources: [
          {
            title: 'Merck Veterinary Manual — Dog Owners',
            url: 'https://www.merckvetmanual.com/dog-owners',
            publisher: 'Merck Veterinary Manual (DVM Reviewed)',
            verifiedByProfessional: true,
          },
          {
            title: 'ASPCA Animal Poison Control',
            url: 'https://www.aspca.org/pet-care/animal-poison-control',
            publisher: 'ASPCA Animal Poison Control Center',
            verifiedByProfessional: true,
          },
        ],
      },
      dog: activeDogContext,
      ownerName: user?.displayName || undefined,
      ownerNotes: ownerSymptoms,
      imageThumbnailDataUrl: processedImage.thumbnailDataUrl,
      recentLogs: selectedDog ? recentLogsForDog : [],
      filename: `CaninePulse_Intake_${activeDogContext.name || 'Dog'}.pdf`,
      language,
    });
  };

  const displayedPhotoUrl =
    processedImage && viewEnhanced && processedImage.enhancedDataUrl
      ? processedImage.enhancedDataUrl
      : processedImage?.originalDataUrl;

  return (
    <div className="space-y-8">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFileSelected(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {!processedImage && (
        <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div>
              <p className="text-xs font-medium tracking-wide text-teal-700">{t.photo.kicker}</p>
              <h1 className="font-display mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                {t.photo.heroTitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                {t.photo.heroBody}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={openLiveCamera}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
                >
                  <Camera className="h-4 w-4 shrink-0" />
                  <span>{t.photo.takePhoto}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Upload className="h-4 w-4 shrink-0" />
                  <span>{t.photo.uploadPhoto}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLoadSampleDog}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="h-4 w-4 shrink-0 text-teal-700" />
                  <span>{t.photo.trySample}</span>
                </button>
                {installSlot}
                {languageSlot}
              </div>

              {cameraError && <p className="mt-3 text-sm text-amber-800">{cameraError}</p>}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{t.photo.feat1Title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.photo.feat1Desc}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t.photo.feat2Title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.photo.feat2Desc}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{t.photo.feat3Title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{t.photo.feat3Desc}</p>
              </div>
            </div>
          </div>

          <div className="relative min-h-[260px] bg-slate-100 lg:col-span-5">
            <img
              src={HERO_DOG_IMAGE}
              alt="Calm golden retriever sitting on an exam mat inside a sunlit veterinary clinic"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        </section>
      )}

      {!processedImage && (
        <VetInteractiveChat
          language={language}
          dogProfile={activeDogContext}
          analysis={null}
          ownerSymptoms={ownerSymptoms}
          messages={chatMessages}
          onMessagesChange={setChatMessages}
          onOpenEmergency={() => onNavigateTab('emergency')}
        />
      )}

      {processedImage && (
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {t.photo.submittedTitle}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
                    {processedImage.metrics.width}×{processedImage.metrics.height}px · {t.photo.brightness}{' '}
                    {Math.round(processedImage.metrics.brightness)}/255 ·{' '}
                    {processedImage.metrics.wasEnhanced ? t.photo.autoEnhanced : t.photo.goodClarity}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProcessedImage(null);
                    setAnalysis(null);
                    setAnalysisError(null);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                  <span>{t.photo.change}</span>
                </button>
              </div>

              <div className="relative aspect-[4/3] w-full bg-slate-100">
                {displayedPhotoUrl && (
                  <img
                    src={displayedPhotoUrl}
                    alt="Dog submitted for veterinary triage assessment"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>

              {processedImage.metrics.wasEnhanced && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
                  <span className="text-xs text-slate-700">{t.photo.lowLightBanner}</span>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-200/80 p-1">
                    <button
                      type="button"
                      onClick={() => setViewEnhanced(true)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        viewEnhanced ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.photo.enhanced}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewEnhanced(false)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        !viewEnhanced ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.photo.original}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {t.photo.dogDetailsTitle}
                </h3>
                {languageSlot}
              </div>

              {dogs.length > 0 ? (
                <div className="mt-4">
                  <label htmlFor="dog-select" className="block text-xs font-medium text-slate-700">
                    {t.photo.selectSavedDog}
                  </label>
                  <select
                    id="dog-select"
                    value={selectedDogId}
                    onChange={(e) => onSelectDogId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {dogs.map((dog) => (
                      <option key={dog.id} value={dog.id}>
                        {dog.name} — {dog.breed} ({dog.ageYears} yrs, {dog.weightKg} kg)
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">{t.photo.dogName}</label>
                    <input
                      type="text"
                      value={guestDogName}
                      onChange={(e) => setGuestDogName(e.target.value)}
                      placeholder="Milo"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">{t.photo.breed}</label>
                    <input
                      type="text"
                      value={guestDogBreed}
                      onChange={(e) => setGuestDogBreed(e.target.value)}
                      placeholder="Beagle"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">{t.photo.ageYears}</label>
                    <input
                      type="number"
                      min="0"
                      max="30"
                      step="0.5"
                      value={guestDogAge}
                      onChange={(e) => setGuestDogAge(e.target.value)}
                      placeholder="4"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">{t.photo.weightKg}</label>
                    <input
                      type="number"
                      min="0.5"
                      max="120"
                      step="0.5"
                      value={guestDogWeight}
                      onChange={(e) => setGuestDogWeight(e.target.value)}
                      placeholder="14"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="mt-4">
                <label htmlFor="owner-symptoms" className="block text-xs font-medium text-slate-700">
                  {t.photo.symptomsLabel}
                </label>
                <textarea
                  id="owner-symptoms"
                  rows={3}
                  value={ownerSymptoms}
                  onChange={(e) => setOwnerSymptoms(e.target.value)}
                  placeholder={t.photo.symptomsPlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div className="mt-5 border-t border-slate-200 pt-4">
                <p className="text-xs font-semibold text-rose-800">{t.photo.redFlagsPrompt}</p>
                <div className="mt-2.5 space-y-2">
                  {t.photo.redFlags.map((flag) => {
                    const checked = checkedRedFlags.includes(flag);
                    return (
                      <label
                        key={flag}
                        className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRedFlag(flag)}
                          className="h-4 w-4 rounded border-slate-300 text-rose-600 focus:ring-rose-600"
                        />
                        <span>{flag}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={isAnalyzing || isProcessingImage}
                  onClick={handleRunAnalysis}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{t.photo.analyzingBtn}</span>
                    </>
                  ) : (
                    <>
                      <Stethoscope className="h-4 w-4" />
                      <span>{t.photo.analyzeBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {analysisError && (
              <div className="space-y-5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-950">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                  <div>
                    <h3 className="font-display text-base font-semibold">Error</h3>
                    <p className="mt-1 text-sm leading-relaxed text-rose-900">{analysisError}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-rose-200/80 pt-4">
                  <button
                    type="button"
                    onClick={handleDownloadManualPdf}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                  >
                    <FileDown className="h-4 w-4" />
                    <span>{t.photo.manualPdfBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('emergency')}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 whitespace-nowrap"
                  >
                    <AlertOctagon className="h-4 w-4" />
                    <span>{t.photo.openEmergencyBtn}</span>
                  </button>
                </div>

                <div className="border-t border-rose-200/80 pt-4">
                  <p className="text-xs font-semibold text-rose-950">
                    {t.photo.trustedResourcesTitle}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs">
                    <a
                      href="https://www.merckvetmanual.com/dog-owners"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-900 underline hover:text-teal-700"
                    >
                      Merck Veterinary Manual <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://www.avma.org/resources-tools/pet-owners"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-900 underline hover:text-teal-700"
                    >
                      AVMA Pet Care <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://www.vet.cornell.edu/departments-centers-and-institutes/riney-canine-health-center"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-900 underline hover:text-teal-700"
                    >
                      Cornell Canine Health <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href="https://www.aspca.org/pet-care/animal-poison-control"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-900 underline hover:text-teal-700"
                    >
                      ASPCA Poison Control <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            )}

            {!analysis && !isAnalyzing && !analysisError && (
              <div className="flex h-full min-h-[360px] flex-col justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <Sparkles className="mx-auto h-8 w-8 text-teal-700" />
                <h3 className="font-display mt-4 text-lg font-semibold text-slate-900">
                  {t.photo.readyTitle}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                  {t.photo.readyBody}
                </p>
              </div>
            )}

            {isAnalyzing && (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
                <div className="flex items-center gap-3 text-teal-800">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <h3 className="font-display text-base font-semibold">{t.photo.evaluatingTitle}</h3>
                </div>
                <div className="space-y-3 pt-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-slate-100" />
                  <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
                </div>
              </div>
            )}

            {analysis && (
              <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                {(() => {
                  const meta = triageMeta[analysis.triageLevel] || triageMeta.monitor;
                  return (
                    <div className={`rounded-xl border p-5 ${meta.borderClass} ${meta.bgClass}`}>
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          {analysis.triageLevel === 'emergency_now' ? (
                            <AlertOctagon className={`mt-0.5 h-6 w-6 shrink-0 ${meta.textClass}`} />
                          ) : analysis.triageLevel === 'routine' ? (
                            <CheckCircle2 className={`mt-0.5 h-6 w-6 shrink-0 ${meta.textClass}`} />
                          ) : (
                            <AlertTriangle className={`mt-0.5 h-6 w-6 shrink-0 ${meta.textClass}`} />
                          )}
                          <div>
                            <p className={`font-display text-lg font-semibold ${meta.textClass}`}>
                              {meta.label}
                            </p>
                            <p className={`mt-1 text-sm ${meta.textClass}`}>{meta.summary}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleDownloadPdf}
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                          >
                            <FileDown className="h-4 w-4" />
                            <span>{t.photo.downloadPdf}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSavingRecord || Boolean(savedRecordId)}
                            onClick={handleSaveToMedicalRecord}
                            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
                          >
                            {isSavingRecord ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4 text-teal-700" />
                            )}
                            <span>{savedRecordId ? t.photo.savedRecord : t.photo.saveRecord}</span>
                          </button>
                        </div>
                      </div>

                      {saveFeedback && (
                        <div className="mt-3 border-t border-slate-200/70 pt-3 text-xs font-medium text-slate-800">
                          {saveFeedback}{' '}
                          {!selectedDog && user && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('records')}
                              className="underline hover:text-teal-800"
                            >
                              {t.photo.createProfilePrompt}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {analysis.triageLevel === 'emergency_now' && (
                  <div className="rounded-xl border border-rose-300 bg-rose-50/70 p-5">
                    <h3 className="font-display text-base font-semibold text-rose-950">
                      {t.photo.immediateStepsTitle}
                    </h3>
                    <ul className="mt-2.5 space-y-1.5 text-sm text-rose-950">
                      {analysis.emergencySteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="font-mono text-xs font-semibold tabular-nums text-rose-700">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-rose-200 pt-3 text-xs font-medium text-rose-900">
                      <span>ASPCA Poison Control: (888) 426-4435</span>
                      <span aria-hidden="true">·</span>
                      <a
                        href="https://www.google.com/maps/search/24+hour+emergency+veterinarian+near+me"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline hover:text-rose-700"
                      >
                        {t.photo.find24hVet}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}

                <div className="space-y-5 border-b border-slate-200 pb-6">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {t.photo.howFeelsTitle}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {analysis.howDogFeels}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {t.photo.illnessTitle}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {analysis.illnessPossibilities}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 border-b border-slate-200 pb-6 md:grid-cols-2">
                  <div>
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {t.photo.visualObsTitle}
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                      {analysis.visualObservations.map((obs, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" />
                          <span>{obs}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {t.photo.limitationsTitle}
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-600">
                      {analysis.limitationsFromPhoto.map((lim, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-b border-slate-200 pb-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="font-semibold text-slate-900">{t.photo.photoQualityLabel}</span>
                    <span className="capitalize">{analysis.imageQualityStatus.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{analysis.imageQualityNotes}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6 border-b border-slate-200 pb-6 md:grid-cols-2">
                  <div>
                    <h4 className="font-display text-sm font-semibold text-teal-900">
                      {t.photo.doTitle}
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                      {analysis.actionableDo.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-display text-sm font-semibold text-rose-900">
                      {t.photo.avoidTitle}
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-sm text-slate-700">
                      {analysis.actionableAvoid.map((item, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="border-b border-slate-200 pb-6">
                  <h4 className="font-display text-sm font-semibold text-slate-900">
                    {t.photo.vetQuestionsTitle}
                  </h4>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700">
                    {analysis.vetQuestions.map((q, i) => (
                      <li key={i}>
                        <span className="mr-2 font-mono text-xs text-slate-400 tabular-nums">
                          0{i + 1}.
                        </span>
                        {q}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-700" />
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {t.photo.sourcesTitle}
                    </h4>
                  </div>
                  {analysis.verifiedSources.length > 0 ? (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {analysis.verifiedSources.map((src, i) => (
                        <li key={i} className="py-2.5">
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-start justify-between gap-3 text-sm"
                          >
                            <div>
                              <p className="font-medium text-slate-900 group-hover:text-teal-800 group-hover:underline">
                                {src.title}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {src.publisher}
                                {src.verifiedByProfessional && (
                                  <>
                                    <span aria-hidden="true"> · </span>
                                    <span className="font-medium text-teal-800">
                                      {t.photo.verifiedAuthority}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                            <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-700" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">{t.photo.noSourcesNote}</p>
                  )}
                </div>
              </div>
            )}

            {analysis && (
              <div className="mt-6">
                <VetInteractiveChat
                  language={language}
                  dogProfile={activeDogContext}
                  analysis={analysis}
                  ownerSymptoms={ownerSymptoms}
                  messages={chatMessages}
                  onMessagesChange={setChatMessages}
                  onOpenEmergency={() => onNavigateTab('emergency')}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t.photo.cameraTitle}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
              <span className="font-display text-sm font-semibold">{t.photo.cameraTitle}</span>
              <button
                type="button"
                onClick={stopCamera}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative aspect-[4/3] w-full bg-black">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-slate-800 px-5 py-4">
              <p className="text-xs text-slate-400">{t.photo.cameraHint}</p>
              <button
                type="button"
                onClick={captureFromCamera}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 whitespace-nowrap shrink-0"
              >
                <Camera className="h-4 w-4" />
                <span>{t.photo.captureBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
