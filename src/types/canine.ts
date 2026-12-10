export type TriageLevel = 'routine' | 'monitor' | 'urgent_vet' | 'emergency_now';
export type ImageQualityStatus = 'clear' | 'moderate' | 'low_quality';
export type DogSex = 'male' | 'female' | 'unknown';
export type HydrationStatus = 'normal' | 'reduced' | 'excessive' | 'unknown';

export interface VerifiedSource {
  title: string;
  url: string;
  publisher: string;
  verifiedByProfessional: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  photoURL?: string;
  preferredClinicName?: string;
  preferredClinicPhone?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DogProfile {
  id: string;
  ownerId: string;
  name: string;
  breed: string;
  ageYears: number;
  weightKg: number;
  sex: DogSex;
  neutered: boolean;
  allergies?: string;
  medications?: string;
  microchipId?: string;
  vetClinicName?: string;
  vetClinicPhone?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ImageMetrics {
  width: number;
  height: number;
  brightness: number;
  contrast: number;
  sharpness: number;
  wasEnhanced: boolean;
  qualityHint: ImageQualityStatus;
}

export interface DogAnalysisResult {
  isDogDetected: boolean;
  triageLevel: TriageLevel;
  howDogFeels: string;
  illnessPossibilities: string;
  visualObservations: string[];
  limitationsFromPhoto: string[];
  imageQualityStatus: ImageQualityStatus;
  imageQualityNotes: string;
  actionableDo: string[];
  actionableAvoid: string[];
  vetQuestions: string[];
  emergencySteps: string[];
  suggestedComfortScore: number;
  suggestedEnergyScore: number;
  suggestedAppetiteScore: number;
  verifiedSources: VerifiedSource[];
}

export interface HealthAssessment {
  id: string;
  ownerId: string;
  dogId: string;
  dogName: string;
  triageLevel: TriageLevel;
  howDogFeels: string;
  illnessPossibilities: string;
  visualObservations: string[];
  limitationsFromPhoto: string[];
  imageQualityStatus: ImageQualityStatus;
  imageQualityNotes: string;
  actionableDo: string[];
  actionableAvoid: string[];
  vetQuestions: string[];
  emergencySteps: string[];
  verifiedSources: VerifiedSource[];
  comfortScore: number;
  energyScore: number;
  appetiteScore: number;
  ownerNotes?: string;
  imageThumbnailDataUrl?: string;
  createdAt?: unknown;
}

export interface HealthLog {
  id: string;
  ownerId: string;
  dogId: string;
  recordedDate: string; // YYYY-MM-DD
  comfortScore: number;
  energyScore: number;
  appetiteScore: number;
  hydrationStatus: HydrationStatus;
  weightKg?: number;
  symptomsSummary?: string;
  notes?: string;
  sourceType: 'photo_triage' | 'daily_checkin';
  assessmentId?: string;
  createdAt?: unknown;
}

export interface EmergencyGuidanceResult {
  severityLevel: 'emergency_now' | 'urgent_same_day';
  headline: string;
  immediateSteps: string[];
  doNotDo: string[];
  whatToTellVet: string[];
  poisonWarning: string;
  verifiedSources: VerifiedSource[];
}

export interface VetChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  escalateToEmergency?: boolean;
  suggestedFollowUps?: string[];
  verifiedSources?: VerifiedSource[];
}
