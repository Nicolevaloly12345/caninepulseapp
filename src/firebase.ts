import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  DogAnalysisResult,
  DogProfile,
  HealthAssessment,
  HealthLog,
  HydrationStatus,
  UserProfile,
} from './types/canine';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: client is offline.');
    }
  }
}

testConnection();

export function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function clampString(val: string | undefined, maxLen: number): string | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function clampScore(val: number | undefined, fallback = 7): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(10, Math.max(1, Math.round(n)));
}

function clampStringArray(arr: string[] | undefined, maxItems: number, maxItemLen = 400): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxItemLen));
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await upsertUserProfile(result.user);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function upsertUserProfile(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const existingSnap = await getDoc(userRef);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'Dog Caregiver').slice(0, 120);
    const basePayload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      updatedAt: serverTimestamp(),
    };
    if (user.email) basePayload.email = user.email.slice(0, 200);
    if (user.photoURL) basePayload.photoURL = user.photoURL.slice(0, 500);

    if (!existingSnap.exists()) {
      await setDoc(userRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserClinicPreferences(
  uid: string,
  preferredClinicName: string,
  preferredClinicPhone: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    const clinicName = clampString(preferredClinicName, 140);
    const clinicPhone = clampString(preferredClinicPhone, 40);
    if (clinicName !== undefined) payload.preferredClinicName = clinicName;
    if (clinicPhone !== undefined) payload.preferredClinicPhone = clinicPhone;
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as UserProfile) : null);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeDogs(
  ownerId: string,
  onData: (dogs: DogProfile[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'dogs';
  const q = query(
    collection(db, 'dogs'),
    where('ownerId', '==', ownerId),
    orderBy('updatedAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as DogProfile));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveDogProfile(
  ownerId: string,
  input: Omit<DogProfile, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const id = existingId || generateSafeId('dog');
  const path = `dogs/${id}`;
  try {
    const cleanPayload: Record<string, unknown> = {
      id,
      ownerId,
      name: input.name.trim().slice(0, 80),
      breed: input.breed.trim().slice(0, 100),
      ageYears: Math.min(35, Math.max(0, Number(input.ageYears) || 0)),
      weightKg: Math.min(150, Math.max(0.5, Number(input.weightKg) || 1)),
      sex: input.sex,
      neutered: Boolean(input.neutered),
      updatedAt: serverTimestamp(),
    };

    const allergies = clampString(input.allergies, 500);
    const medications = clampString(input.medications, 500);
    const microchipId = clampString(input.microchipId, 64);
    const vetClinicName = clampString(input.vetClinicName, 140);
    const vetClinicPhone = clampString(input.vetClinicPhone, 40);
    const notes = clampString(input.notes, 1000);

    if (allergies) cleanPayload.allergies = allergies;
    if (medications) cleanPayload.medications = medications;
    if (microchipId) cleanPayload.microchipId = microchipId;
    if (vetClinicName) cleanPayload.vetClinicName = vetClinicName;
    if (vetClinicPhone) cleanPayload.vetClinicPhone = vetClinicPhone;
    if (notes) cleanPayload.notes = notes;

    if (existingId) {
      const updateFields = { ...cleanPayload };
      delete updateFields.id;
      delete updateFields.ownerId;
      await updateDoc(doc(db, 'dogs', id), updateFields);
    } else {
      await setDoc(doc(db, 'dogs', id), {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteDogProfile(dogId: string): Promise<void> {
  const path = `dogs/${dogId}`;
  try {
    await deleteDoc(doc(db, 'dogs', dogId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeAssessments(
  ownerId: string,
  onData: (items: HealthAssessment[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'assessments';
  const q = query(
    collection(db, 'assessments'),
    where('ownerId', '==', ownerId),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as HealthAssessment));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveHealthAssessmentAndLog(params: {
  ownerId: string;
  dog: DogProfile;
  analysis: DogAnalysisResult;
  ownerNotes?: string;
  imageThumbnailDataUrl?: string;
}): Promise<{ assessmentId: string; logId: string }> {
  const { ownerId, dog, analysis, ownerNotes, imageThumbnailDataUrl } = params;
  const assessmentId = generateSafeId('assess');
  const logId = generateSafeId('log');
  const today = new Date().toISOString().slice(0, 10);

  const comfortScore = clampScore(analysis.suggestedComfortScore, 7);
  const energyScore = clampScore(analysis.suggestedEnergyScore, 7);
  const appetiteScore = clampScore(analysis.suggestedAppetiteScore, 7);

  const assessmentPayload: Record<string, unknown> = {
    id: assessmentId,
    ownerId,
    dogId: dog.id,
    dogName: dog.name.slice(0, 80),
    triageLevel: analysis.triageLevel,
    howDogFeels: (analysis.howDogFeels || 'Visual evaluation completed.').slice(0, 2000),
    illnessPossibilities: (analysis.illnessPossibilities || 'See clinical observations.').slice(0, 2500),
    visualObservations: clampStringArray(analysis.visualObservations, 12, 350),
    limitationsFromPhoto: clampStringArray(analysis.limitationsFromPhoto, 10, 350),
    imageQualityStatus: analysis.imageQualityStatus,
    imageQualityNotes: (analysis.imageQualityNotes || '').slice(0, 600),
    actionableDo: clampStringArray(analysis.actionableDo, 12, 350),
    actionableAvoid: clampStringArray(analysis.actionableAvoid, 12, 350),
    vetQuestions: clampStringArray(analysis.vetQuestions, 12, 350),
    emergencySteps: clampStringArray(analysis.emergencySteps, 12, 350),
    verifiedSources: (analysis.verifiedSources || []).slice(0, 12),
    comfortScore,
    energyScore,
    appetiteScore,
    createdAt: serverTimestamp(),
  };

  const cleanNotes = clampString(ownerNotes, 1000);
  if (cleanNotes) assessmentPayload.ownerNotes = cleanNotes;
  if (imageThumbnailDataUrl && imageThumbnailDataUrl.length <= 250000) {
    assessmentPayload.imageThumbnailDataUrl = imageThumbnailDataUrl;
  }

  try {
    await setDoc(doc(db, 'assessments', assessmentId), assessmentPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `assessments/${assessmentId}`);
  }

  const logPayload: Record<string, unknown> = {
    id: logId,
    ownerId,
    dogId: dog.id,
    recordedDate: today,
    comfortScore,
    energyScore,
    appetiteScore,
    hydrationStatus: 'unknown' as HydrationStatus,
    weightKg: dog.weightKg,
    symptomsSummary: (cleanNotes || analysis.triageLevel).slice(0, 300),
    notes: analysis.howDogFeels.slice(0, 800),
    sourceType: 'photo_triage',
    assessmentId,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'healthLogs', logId), logPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `healthLogs/${logId}`);
  }

  return { assessmentId, logId };
}

export async function updateAssessmentOwnerNotes(
  assessmentId: string,
  ownerNotes: string
): Promise<void> {
  const path = `assessments/${assessmentId}`;
  try {
    await updateDoc(doc(db, 'assessments', assessmentId), {
      ownerNotes: ownerNotes.trim().slice(0, 1000),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHealthAssessment(assessmentId: string): Promise<void> {
  const path = `assessments/${assessmentId}`;
  try {
    await deleteDoc(doc(db, 'assessments', assessmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeHealthLogs(
  ownerId: string,
  onData: (logs: HealthLog[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const path = 'healthLogs';
  const q = query(
    collection(db, 'healthLogs'),
    where('ownerId', '==', ownerId),
    orderBy('recordedDate', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as HealthLog));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createDailyHealthLog(params: {
  ownerId: string;
  dogId: string;
  recordedDate: string;
  comfortScore: number;
  energyScore: number;
  appetiteScore: number;
  hydrationStatus: HydrationStatus;
  weightKg?: number;
  symptomsSummary?: string;
  notes?: string;
}): Promise<string> {
  const id = generateSafeId('log');
  const path = `healthLogs/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      ownerId: params.ownerId,
      dogId: params.dogId,
      recordedDate: params.recordedDate.slice(0, 10),
      comfortScore: clampScore(params.comfortScore, 7),
      energyScore: clampScore(params.energyScore, 7),
      appetiteScore: clampScore(params.appetiteScore, 7),
      hydrationStatus: params.hydrationStatus,
      sourceType: 'daily_checkin',
      createdAt: serverTimestamp(),
    };

    if (params.weightKg !== undefined && Number(params.weightKg) > 0) {
      payload.weightKg = Math.min(150, Math.max(0.5, Number(params.weightKg)));
    }
    const symptoms = clampString(params.symptomsSummary, 300);
    const notes = clampString(params.notes, 800);
    if (symptoms) payload.symptomsSummary = symptoms;
    if (notes) payload.notes = notes;

    await setDoc(doc(db, 'healthLogs', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteHealthLog(logId: string): Promise<void> {
  const path = `healthLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'healthLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
