import React, { useEffect, useState } from 'react';
import {
  Edit3,
  FileDown,
  Loader2,
  LogOut,
  Plus,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  DogProfile,
  DogSex,
  HealthAssessment,
  HealthLog,
  UserProfile,
} from '../types/canine';
import {
  deleteDogProfile,
  deleteHealthAssessment,
  saveDogProfile,
  signInWithGoogle,
  signOutUser,
  updateAssessmentOwnerNotes,
  updateUserClinicPreferences,
} from '../firebase';
import { generateVetPdfReport } from '../utils/pdfReport';
import { getTranslations, type AppLanguage } from '../i18n';
import { LanguageSelector } from './LanguageSelector';

interface DogProfilesViewProps {
  user: User | null;
  userProfile: UserProfile | null;
  dogs: DogProfile[];
  assessments: HealthAssessment[];
  logs: HealthLog[];
  selectedDogId: string;
  onSelectDogId: (id: string) => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
}

export const DogProfilesView: React.FC<DogProfilesViewProps> = ({
  user,
  userProfile,
  dogs,
  assessments,
  logs,
  selectedDogId,
  onSelectDogId,
  language,
  onChangeLanguage,
}) => {
  const t = getTranslations(language);
  const [editingDogId, setEditingDogId] = useState<string | null>(null);
  const [showDogForm, setShowDogForm] = useState(false);

  const [name, setName] = useState('');
  const [breed, setBreed] = useState('');
  const [ageYears, setAgeYears] = useState('3');
  const [weightKg, setWeightKg] = useState('15');
  const [sex, setSex] = useState<DogSex>('male');
  const [neutered, setNeutered] = useState(true);
  const [allergies, setAllergies] = useState('');
  const [medications, setMedications] = useState('');
  const [microchipId, setMicrochipId] = useState('');
  const [vetClinicName, setVetClinicName] = useState('');
  const [vetClinicPhone, setVetClinicPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [savingDog, setSavingDog] = useState(false);
  const [dogFormError, setDogFormError] = useState<string | null>(null);

  const [clinicNamePref, setClinicNamePref] = useState(userProfile?.preferredClinicName || '');
  const [clinicPhonePref, setClinicPhonePref] = useState(userProfile?.preferredClinicPhone || '');
  const [savingClinic, setSavingClinic] = useState(false);
  const [clinicSavedMsg, setClinicSavedMsg] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setClinicNamePref(userProfile.preferredClinicName || '');
      setClinicPhonePref(userProfile.preferredClinicPhone || '');
    }
  }, [userProfile]);

  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');

  const openNewDogForm = () => {
    setEditingDogId(null);
    setName('');
    setBreed('');
    setAgeYears('3');
    setWeightKg('15');
    setSex('male');
    setNeutered(true);
    setAllergies('');
    setMedications('');
    setMicrochipId('');
    setVetClinicName(userProfile?.preferredClinicName || '');
    setVetClinicPhone(userProfile?.preferredClinicPhone || '');
    setNotes('');
    setDogFormError(null);
    setShowDogForm(true);
  };

  const openEditDogForm = (dog: DogProfile) => {
    setEditingDogId(dog.id);
    setName(dog.name);
    setBreed(dog.breed);
    setAgeYears(String(dog.ageYears));
    setWeightKg(String(dog.weightKg));
    setSex(dog.sex);
    setNeutered(dog.neutered);
    setAllergies(dog.allergies || '');
    setMedications(dog.medications || '');
    setMicrochipId(dog.microchipId || '');
    setVetClinicName(dog.vetClinicName || '');
    setVetClinicPhone(dog.vetClinicPhone || '');
    setNotes(dog.notes || '');
    setDogFormError(null);
    setShowDogForm(true);
  };

  const handleSaveDog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingDog(true);
    setDogFormError(null);
    try {
      const id = await saveDogProfile(
        user.uid,
        {
          name,
          breed,
          ageYears: Number(ageYears),
          weightKg: Number(weightKg),
          sex,
          neutered,
          allergies,
          medications,
          microchipId,
          vetClinicName,
          vetClinicPhone,
          notes,
        },
        editingDogId || undefined
      );
      onSelectDogId(id);
      setShowDogForm(false);
    } catch (err) {
      setDogFormError(err instanceof Error ? err.message : 'Unable to save dog profile.');
    } finally {
      setSavingDog(false);
    }
  };

  const handleSaveClinicPrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingClinic(true);
    setClinicSavedMsg(null);
    try {
      await updateUserClinicPreferences(user.uid, clinicNamePref, clinicPhonePref);
      setClinicSavedMsg(language === 'es' ? 'Clínica preferida guardada.' : 'Preferred clinic saved.');
    } catch (err) {
      setClinicSavedMsg(err instanceof Error ? err.message : 'Unable to update preferences.');
    } finally {
      setSavingClinic(false);
    }
  };

  const handleSaveNote = async (assessmentId: string) => {
    await updateAssessmentOwnerNotes(assessmentId, editingNoteText);
    setEditingNoteId(null);
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
        <Shield className="mx-auto h-10 w-10 text-teal-700" />
        <h1 className="font-display mt-4 text-2xl font-semibold text-slate-900">
          {t.records.signInTitle}
        </h1>
        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600">
          {t.records.signInBody}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={async () => {
              setSignInError(null);
              try {
                await signInWithGoogle();
              } catch (err) {
                setSignInError(err instanceof Error ? err.message : 'Sign-in failed or blocked.');
              }
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <UserCheck className="h-4 w-4" />
            <span>{t.records.signInBtn}</span>
          </button>
          <LanguageSelector
            language={language}
            onChange={onChangeLanguage}
            label={t.nav.languageLabel}
          />
        </div>
        {signInError && (
          <p className="mx-auto mt-3 max-w-md text-xs text-rose-700">{signInError}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 gap-6 rounded-2xl border border-slate-200 bg-white p-6 lg:grid-cols-12">
        <div className="flex flex-wrap items-center justify-between gap-4 lg:col-span-5">
          <div className="flex items-center gap-4">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-100 font-display text-base font-semibold text-teal-900">
                {(user.displayName || 'U')[0]}
              </div>
            )}
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {user.displayName || 'Dog Caregiver'}
              </h2>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSelector
              language={language}
              onChange={onChangeLanguage}
              label={t.nav.languageLabel}
            />
            <button
              type="button"
              onClick={() => signOutUser()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.records.signOut}</span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveClinicPrefs}
          className="flex flex-wrap items-end gap-3 border-t border-slate-200 pt-4 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
        >
          <div className="min-w-[180px] flex-1">
            <label className="block text-xs font-medium text-slate-700">
              {t.records.preferredClinic}
            </label>
            <input
              type="text"
              maxLength={140}
              value={clinicNamePref}
              onChange={(e) => setClinicNamePref(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
          <div className="min-w-[150px] flex-1">
            <label className="block text-xs font-medium text-slate-700">{t.records.clinicPhone}</label>
            <input
              type="tel"
              maxLength={40}
              value={clinicPhonePref}
              onChange={(e) => setClinicPhonePref(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
            />
          </div>
          <button
            type="submit"
            disabled={savingClinic}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
          >
            {savingClinic ? t.records.saving : t.records.saveClinic}
          </button>
          {clinicSavedMsg && <p className="w-full text-xs text-teal-800">{clinicSavedMsg}</p>}
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              {t.records.patientsTitle}
            </h2>
            <p className="text-sm text-slate-600">{t.records.patientsSub}</p>
          </div>
          <button
            type="button"
            onClick={openNewDogForm}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>{t.records.addDogBtn}</span>
          </button>
        </div>

        {showDogForm && (
          <form onSubmit={handleSaveDog} className="rounded-2xl border border-teal-200 bg-white p-6">
            <h3 className="font-display text-base font-semibold text-slate-900">
              {editingDogId ? t.records.editDogTitle : t.records.newDogTitle}
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.nameLabel}</label>
                <input
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.breedLabel}</label>
                <input
                  required
                  maxLength={100}
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.ageLabel}</label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0"
                  max="35"
                  value={ageYears}
                  onChange={(e) => setAgeYears(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.weightLabel}</label>
                <input
                  required
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="150"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.sexLabel}</label>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as DogSex)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="male">{t.records.male}</option>
                  <option value="female">{t.records.female}</option>
                  <option value="unknown">{t.records.unknown}</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                  <input
                    type="checkbox"
                    checked={neutered}
                    onChange={(e) => setNeutered(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700"
                  />
                  <span>{t.records.neuteredLabel}</span>
                </label>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.microchipLabel}</label>
                <input
                  maxLength={64}
                  value={microchipId}
                  onChange={(e) => setMicrochipId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.vetClinicLabel}</label>
                <input
                  maxLength={140}
                  value={vetClinicName}
                  onChange={(e) => setVetClinicName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.records.vetPhoneLabel}</label>
                <input
                  maxLength={40}
                  value={vetClinicPhone}
                  onChange={(e) => setVetClinicPhone(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">{t.records.allergiesLabel}</label>
                <input
                  maxLength={500}
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700">{t.records.medicationsLabel}</label>
                <input
                  maxLength={500}
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-medium text-slate-700">{t.records.notesLabel}</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {dogFormError && <p className="mt-3 text-sm text-rose-700">{dogFormError}</p>}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDogForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.records.cancel}
              </button>
              <button
                type="submit"
                disabled={savingDog}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                {savingDog && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{editingDogId ? t.records.saveChanges : t.records.createProfile}</span>
              </button>
            </div>
          </form>
        )}

        {dogs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            {t.records.noDogsYet}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {dogs.map((dog) => {
              const isSelected = dog.id === selectedDogId;
              return (
                <div
                  key={dog.id}
                  className={`rounded-2xl border p-5 transition-colors ${
                    isSelected ? 'border-teal-600 bg-teal-50/40' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-slate-900">
                        {dog.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {dog.breed} · <span className="font-mono tabular-nums">{dog.ageYears} yrs</span> ·{' '}
                        <span className="font-mono tabular-nums">{dog.weightKg} kg</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditDogForm(dog)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        aria-label={`Edit ${dog.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDogProfile(dog.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        aria-label={`Delete ${dog.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p>
                      <strong className="text-slate-800">{t.records.allergiesLabel}:</strong>{' '}
                      {dog.allergies || '—'}
                    </p>
                    <p>
                      <strong className="text-slate-800">{t.records.medicationsLabel}:</strong>{' '}
                      {dog.medications || '—'}
                    </p>
                    {dog.vetClinicName && (
                      <p>
                        <strong className="text-slate-800">{t.records.vetClinicLabel}:</strong>{' '}
                        {dog.vetClinicName}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70">
                    <button
                      type="button"
                      onClick={() => onSelectDogId(dog.id)}
                      className={`w-full rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-teal-700 text-white'
                          : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      {isSelected ? t.records.activeSelected : t.records.setActive}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            {t.records.savedAssessmentsTitle}
          </h2>
          <p className="text-sm text-slate-600">{t.records.savedAssessmentsSub}</p>
        </div>

        {assessments.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            {t.records.noAssessmentsYet}
          </div>
        ) : (
          <div className="space-y-4">
            {assessments.map((item) => {
              const linkedDog = dogs.find((d) => d.id === item.dogId) || null;
              const dogLogs = logs.filter((l) => l.dogId === item.dogId);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start"
                >
                  {item.imageThumbnailDataUrl && (
                    <img
                      src={item.imageThumbnailDataUrl}
                      alt={`Assessment for ${item.dogName}`}
                      referrerPolicy="no-referrer"
                      className="h-28 w-36 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-semibold text-slate-900">
                          {item.dogName}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="font-semibold capitalize text-slate-800">
                            {item.triageLevel.replace('_', ' ')}
                          </span>
                          <span aria-hidden="true"> · </span>
                          {t.trends.comfort}{' '}
                          <span className="font-mono tabular-nums">{item.comfortScore}/10</span>
                          <span aria-hidden="true"> · </span>
                          <span className="capitalize">{item.imageQualityStatus.replace('_', ' ')}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            generateVetPdfReport({
                              analysis: {
                                isDogDetected: true,
                                triageLevel: item.triageLevel,
                                howDogFeels: item.howDogFeels,
                                illnessPossibilities: item.illnessPossibilities,
                                visualObservations: item.visualObservations,
                                limitationsFromPhoto: item.limitationsFromPhoto,
                                imageQualityStatus: item.imageQualityStatus,
                                imageQualityNotes: item.imageQualityNotes,
                                actionableDo: item.actionableDo,
                                actionableAvoid: item.actionableAvoid,
                                vetQuestions: item.vetQuestions,
                                emergencySteps: item.emergencySteps,
                                suggestedComfortScore: item.comfortScore,
                                suggestedEnergyScore: item.energyScore,
                                suggestedAppetiteScore: item.appetiteScore,
                                verifiedSources: item.verifiedSources,
                              },
                              dog: linkedDog || { name: item.dogName },
                              ownerName: user.displayName || undefined,
                              ownerNotes: item.ownerNotes,
                              imageThumbnailDataUrl: item.imageThumbnailDataUrl,
                              recentLogs: [...dogLogs].reverse(),
                              language,
                            })
                          }
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <FileDown className="h-3.5 w-3.5" />
                          <span>{t.records.vetPdfBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHealthAssessment(item.id)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-slate-700">{item.howDogFeels}</p>

                    {editingNoteId === item.id ? (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={editingNoteText}
                          onChange={(e) => setEditingNoteText(e.target.value)}
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveNote(item.id)}
                          className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          {t.records.saveNote}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span>
                          {t.records.ownerNotesLabel} {item.ownerNotes || '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(item.id);
                            setEditingNoteText(item.ownerNotes || '');
                          }}
                          className="text-teal-700 underline hover:text-teal-800"
                        >
                          {t.records.editNote}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
