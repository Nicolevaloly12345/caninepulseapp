import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  AlertOctagon,
  Calculator,
  Camera,
  FolderHeart,
  UserCheck,
} from 'lucide-react';
import {
  auth,
  signInWithGoogle,
  subscribeAssessments,
  subscribeDogs,
  subscribeHealthLogs,
  subscribeUserProfile,
  upsertUserProfile,
} from './firebase';
import type {
  DogProfile,
  HealthAssessment,
  HealthLog,
  UserProfile,
} from './types/canine';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { LanguageSelector } from './components/LanguageSelector';
import { PhotoTriageWorkspace } from './components/PhotoTriageWorkspace';
import { EmergencyTriageView } from './components/EmergencyTriageView';
import { HealthTrendsView } from './components/HealthTrendsView';
import { DogProfilesView } from './components/DogProfilesView';
import { CanineMathLabView } from './components/CanineMathLabView';
import {
  detectInitialLanguage,
  getTranslations,
  type AppLanguage,
} from './i18n';

type AppTab = 'photo' | 'emergency' | 'trends' | 'math' | 'records';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('photo');
  const [language, setLanguage] = useState<AppLanguage>(() => detectInitialLanguage());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [dogs, setDogs] = useState<DogProfile[]>([]);
  const [assessments, setAssessments] = useState<HealthAssessment[]>([]);
  const [logs, setLogs] = useState<HealthLog[]>([]);
  const [selectedDogId, setSelectedDogId] = useState<string>('');
  const [authError, setAuthError] = useState<string | null>(null);

  const t = getTranslations(language);

  const handleLanguageChange = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem('caninepulse_lang', nextLang);
      document.documentElement.lang = nextLang;
    } catch {
      // Ignore storage failures
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        try {
          await upsertUserProfile(currentUser);
        } catch (err) {
          console.error('Failed to sync user profile:', err);
        }
      } else {
        setUserProfile(null);
        setDogs([]);
        setAssessments([]);
        setLogs([]);
        setSelectedDogId('');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    const unsubProfile = subscribeUserProfile(user.uid, setUserProfile, (err) => {
      console.error(err);
    });
    const unsubDogs = subscribeDogs(
      user.uid,
      (list) => {
        setDogs(list);
        if (list.length > 0 && (!selectedDogId || !list.some((d) => d.id === selectedDogId))) {
          setSelectedDogId(list[0].id);
        }
      },
      (err) => console.error(err)
    );
    const unsubAssessments = subscribeAssessments(user.uid, setAssessments, (err) => {
      console.error(err);
    });
    const unsubLogs = subscribeHealthLogs(user.uid, setLogs, (err) => {
      console.error(err);
    });

    return () => {
      unsubProfile();
      unsubDogs();
      unsubAssessments();
      unsubLogs();
    };
  }, [authReady, user]);

  const selectedDog = useMemo(
    () => dogs.find((d) => d.id === selectedDogId) || null,
    [dogs, selectedDogId]
  );

  const recentLogsForDog = useMemo(
    () => logs.filter((l) => l.dogId === selectedDogId).slice(-14).reverse(),
    [logs, selectedDogId]
  );

  const handleHeaderAccountAction = async () => {
    if (user) {
      setActiveTab('records');
      return;
    }
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in canceled or failed.');
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 pb-20 md:pb-12">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setActiveTab('photo')}
              className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              CaninePulse
            </button>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => setActiveTab('photo')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'photo'
                    ? 'border-b-2 border-teal-700 font-semibold text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                {t.nav.photo}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('emergency')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'emergency'
                    ? 'border-b-2 border-rose-700 font-semibold text-rose-700'
                    : 'hover:text-rose-700'
                }`}
              >
                {t.nav.emergency}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('trends')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'trends'
                    ? 'border-b-2 border-teal-700 font-semibold text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                {t.nav.trends}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('math')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'math'
                    ? 'border-b-2 border-teal-700 font-semibold text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                {t.nav.math}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('records')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'records'
                    ? 'border-b-2 border-teal-700 font-semibold text-teal-800'
                    : 'hover:text-slate-900'
                }`}
              >
                {t.nav.records}
              </button>
            </nav>

            <div className="shrink-0">
              <button
                type="button"
                onClick={handleHeaderAccountAction}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {user ? (user.displayName?.split(' ')[0] || t.nav.myProfile) : t.nav.signIn}
                </span>
              </button>
            </div>
          </div>
        </header>

        {authError && (
          <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
              {authError}
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {activeTab === 'photo' && (
            <PhotoTriageWorkspace
              user={user}
              dogs={dogs}
              selectedDogId={selectedDogId}
              onSelectDogId={setSelectedDogId}
              recentLogsForDog={recentLogsForDog}
              onNavigateTab={setActiveTab}
              language={language}
              installSlot={<PWAInstallButton language={language} />}
              languageSlot={
                <LanguageSelector
                  language={language}
                  onChange={handleLanguageChange}
                  label={t.nav.languageLabel}
                />
              }
            />
          )}

          {activeTab === 'emergency' && (
            <EmergencyTriageView
              user={user}
              selectedDog={selectedDog}
              language={language}
            />
          )}

          {activeTab === 'trends' && (
            <HealthTrendsView
              user={user}
              dogs={dogs}
              selectedDogId={selectedDogId}
              onSelectDogId={setSelectedDogId}
              logs={logs}
              onNavigateTab={setActiveTab}
              language={language}
            />
          )}

          {activeTab === 'math' && (
            <CanineMathLabView
              selectedDog={selectedDog}
              dogs={dogs}
              selectedDogId={selectedDogId}
              onSelectDogId={setSelectedDogId}
              logs={logs}
              language={language}
            />
          )}

          {activeTab === 'records' && (
            <DogProfilesView
              user={user}
              userProfile={userProfile}
              dogs={dogs}
              assessments={assessments}
              logs={logs}
              selectedDogId={selectedDogId}
              onSelectDogId={setSelectedDogId}
              language={language}
              onChangeLanguage={handleLanguageChange}
            />
          )}
        </main>

        <footer className="mx-auto mt-10 max-w-7xl border-t border-slate-200 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p>{t.footer}</p>
            <div className="flex flex-wrap items-center gap-3">
              <LanguageSelector
                language={language}
                onChange={handleLanguageChange}
                label={t.nav.languageLabel}
              />
              <PWAInstallButton language={language} />
            </div>
          </div>
        </footer>

        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 items-center border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
        >
          <button
            type="button"
            onClick={() => setActiveTab('photo')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              activeTab === 'photo' ? 'text-teal-800' : 'text-slate-500'
            }`}
          >
            <Camera className="h-5 w-5" />
            <span>{t.nav.mobilePhoto}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('emergency')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              activeTab === 'emergency' ? 'text-rose-700' : 'text-slate-500'
            }`}
          >
            <AlertOctagon className="h-5 w-5" />
            <span>{t.nav.mobileEmergency}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('trends')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              activeTab === 'trends' ? 'text-teal-800' : 'text-slate-500'
            }`}
          >
            <Activity className="h-5 w-5" />
            <span>{t.nav.mobileTrends}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('math')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              activeTab === 'math' ? 'text-teal-800' : 'text-slate-500'
            }`}
          >
            <Calculator className="h-5 w-5" />
            <span>{t.nav.mobileMath}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('records')}
            className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              activeTab === 'records' ? 'text-teal-800' : 'text-slate-500'
            }`}
          >
            <FolderHeart className="h-5 w-5" />
            <span>{t.nav.mobileRecords}</span>
          </button>
        </nav>

        <OfflineIndicator language={language} />
      </div>
    </ErrorBoundary>
  );
}
