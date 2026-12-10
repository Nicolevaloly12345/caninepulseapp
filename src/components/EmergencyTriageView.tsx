import React, { useState } from 'react';
import {
  AlertOctagon,
  ExternalLink,
  FileDown,
  Loader2,
  MapPin,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { DogProfile, EmergencyGuidanceResult } from '../types/canine';
import { generateVetPdfReport } from '../utils/pdfReport';
import { getTranslations, type AppLanguage } from '../i18n';

const VET_CARE_IMAGE = '/src/assets/images/vet_triage_care_1795110780714.jpg';

interface EmergencyTriageViewProps {
  user: User | null;
  selectedDog: DogProfile | null;
  language: AppLanguage;
}

export const EmergencyTriageView: React.FC<EmergencyTriageViewProps> = ({
  user,
  selectedDog,
  language,
}) => {
  const t = getTranslations(language);
  const [selectedSigns, setSelectedSigns] = useState<string[]>([]);
  const [details, setDetails] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guidance, setGuidance] = useState<EmergencyGuidanceResult | null>(null);

  const toggleSign = (sign: string) => {
    setSelectedSigns((prev) =>
      prev.includes(sign) ? prev.filter((s) => s !== sign) : [...prev, sign]
    );
  };

  const handleGetGuidance = async () => {
    if (selectedSigns.length === 0 && !details.trim()) {
      setError(t.emergency.selectSub);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/emergency-guidance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          symptoms: selectedSigns,
          details,
          dogProfile: selectedDog
            ? {
                name: selectedDog.name,
                breed: selectedDog.breed,
                ageYears: selectedDog.ageYears,
                weightKg: selectedDog.weightKg,
              }
            : undefined,
          language,
        }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        const isProxyAuthBlock = res.status === 401 || res.status === 403;
        throw new Error(
          isProxyAuthBlock
            ? `La sesión o cookies de la vista previa bloquearon la petición (HTTP ${res.status}). Recarga la página o abre la app en una pestaña nueva.`
            : `El servidor devolvió una respuesta inesperada (HTTP ${res.status}). Intenta de nuevo en unos segundos.`
        );
      }
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : `Error HTTP ${res.status}`);
      }
      setGuidance(data as unknown as EmergencyGuidanceResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to retrieve emergency guidance.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadEmergencyPdf = () => {
    if (!guidance) return;
    generateVetPdfReport({
      analysis: {
        isDogDetected: true,
        triageLevel: guidance.severityLevel === 'emergency_now' ? 'emergency_now' : 'urgent_vet',
        howDogFeels: guidance.headline,
        illnessPossibilities: guidance.poisonWarning,
        visualObservations: selectedSigns,
        limitationsFromPhoto: [t.emergency.immediateER],
        imageQualityStatus: 'clear',
        imageQualityNotes: t.emergency.kicker,
        actionableDo: guidance.immediateSteps,
        actionableAvoid: guidance.doNotDo,
        vetQuestions: guidance.whatToTellVet,
        emergencySteps: guidance.immediateSteps,
        suggestedComfortScore: 2,
        suggestedEnergyScore: 2,
        suggestedAppetiteScore: 2,
        verifiedSources: guidance.verifiedSources,
      },
      dog: selectedDog,
      ownerName: user?.displayName || undefined,
      ownerNotes: details,
      filename: `CaninePulse_EMERGENCY_${selectedDog?.name || 'Dog'}.pdf`,
      language,
    });
  };

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-rose-200 bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-8">
          <div>
            <div className="flex items-center gap-2 text-rose-700">
              <AlertOctagon className="h-5 w-5 shrink-0" />
              <span className="text-xs font-semibold tracking-wide uppercase">
                {t.emergency.kicker}
              </span>
            </div>
            <h1 className="font-display mt-2 text-2xl font-semibold text-slate-900 sm:text-3xl [text-wrap:balance]">
              {t.emergency.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {t.emergency.body}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="https://www.google.com/maps/search/24+hour+emergency+veterinarian+near+me"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-800 whitespace-nowrap shrink-0"
            >
              <MapPin className="h-4 w-4" />
              <span>{t.emergency.find24hVet}</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="tel:+18884264435"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Phone className="h-4 w-4 text-rose-700" />
              <span>ASPCA Poison Control: (888) 426-4435</span>
            </a>
            {selectedDog?.vetClinicPhone && (
              <a
                href={`tel:${selectedDog.vetClinicPhone}`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-teal-300 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-900 hover:bg-teal-100 whitespace-nowrap shrink-0"
              >
                <Phone className="h-4 w-4 text-teal-700" />
                <span>{selectedDog.vetClinicName || t.emergency.callPrimaryVet}</span>
              </a>
            )}
          </div>
        </div>

        <div className="relative min-h-[200px] bg-slate-100 lg:col-span-4">
          <img
            src={VET_CARE_IMAGE}
            alt="Licensed veterinarian examining a border collie dog in an exam room"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            {t.emergency.selectTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {selectedDog
              ? `${t.emergency.activePatient} ${selectedDog.name} (${selectedDog.breed}, ${selectedDog.weightKg} kg)`
              : t.emergency.selectSub}
          </p>

          <div className="mt-4 space-y-2">
            {t.emergency.signs.map((sign) => {
              const active = selectedSigns.includes(sign);
              return (
                <label
                  key={sign}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                    active
                      ? 'border-rose-300 bg-rose-50 text-rose-950 font-medium'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={() => toggleSign(sign)}
                    className="h-4 w-4 rounded border-slate-300 text-rose-700 focus:ring-rose-700"
                  />
                  <span>{sign}</span>
                </label>
              );
            })}
          </div>

          <div className="mt-4">
            <label htmlFor="emergency-details" className="block text-xs font-medium text-slate-700">
              {t.emergency.detailsLabel}
            </label>
            <textarea
              id="emergency-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={t.emergency.detailsPlaceholder}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-rose-700 focus:outline-none"
            />
          </div>

          {error && <p className="mt-3 text-sm text-rose-700">{error}</p>}

          <button
            type="button"
            disabled={loading}
            onClick={handleGetGuidance}
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-rose-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-800 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{t.emergency.loadingGuidanceBtn}</span>
              </>
            ) : (
              <>
                <ShieldAlert className="h-4 w-4" />
                <span>{t.emergency.getGuidanceBtn}</span>
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7">
          {!guidance && !loading && (
            <div className="flex h-full min-h-[340px] flex-col justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <ShieldAlert className="mx-auto h-8 w-8 text-rose-700" />
              <h3 className="font-display mt-4 text-lg font-semibold text-slate-900">
                {t.emergency.emptyTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{t.emergency.emptyBody}</p>
              <div className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-4 border-t border-slate-100 pt-5 text-xs">
                <a
                  href="https://www.merckvetmanual.com/dog-owners/emergencies-of-dogs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-teal-800 underline hover:text-teal-700"
                >
                  Merck Vet Manual (Emergencies) <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://www.aspca.org/pet-care/animal-poison-control/toxic-and-non-toxic-plants"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-teal-800 underline hover:text-teal-700"
                >
                  ASPCA Poison Control <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://www.avma.org/resources/pet-owners/emergencycare/first-aid-tips-pet-owners"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-teal-800 underline hover:text-teal-700"
                >
                  AVMA First Aid <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          )}

          {loading && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8">
              <div className="flex items-center gap-3 text-rose-800">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="font-display text-base font-semibold">
                  {t.emergency.loadingTitle}
                </span>
              </div>
              <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
              <div className="h-24 w-full animate-pulse rounded-xl bg-slate-100" />
            </div>
          )}

          {guidance && (
            <div className="space-y-6 rounded-2xl border border-rose-200 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                    {guidance.severityLevel === 'emergency_now'
                      ? t.emergency.immediateER
                      : t.emergency.urgentSameDay}
                  </span>
                  <h3 className="font-display mt-1 text-xl font-semibold text-slate-900">
                    {guidance.headline}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadEmergencyPdf}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <FileDown className="h-4 w-4" />
                  <span>{t.emergency.pdfBtn}</span>
                </button>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  {t.emergency.doNowTitle}
                </h4>
                <ol className="mt-2.5 space-y-2 text-sm text-slate-800">
                  {guidance.immediateSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-xs font-semibold text-teal-700 tabular-nums">
                        {String(i + 1).padStart(2, '0')}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-5 md:grid-cols-2">
                <div>
                  <h4 className="font-display text-sm font-semibold text-rose-900">
                    {t.emergency.avoidTitle}
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                    {guidance.doNotDo.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-slate-900">
                    {t.emergency.tellVetTitle}
                  </h4>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                    {guidance.whatToTellVet.map((item, i) => (
                      <li key={i}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
                <strong>{t.emergency.poisonNoteLabel}</strong> {guidance.poisonWarning}
              </div>

              {guidance.verifiedSources.length > 0 && (
                <div className="border-t border-slate-200 pt-5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-teal-700" />
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      {t.emergency.sourcesTitle}
                    </h4>
                  </div>
                  <ul className="mt-2.5 divide-y divide-slate-100">
                    {guidance.verifiedSources.map((src, i) => (
                      <li key={i} className="py-2">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 text-sm text-slate-800 hover:text-teal-800 hover:underline"
                        >
                          <span>
                            {src.title}{' '}
                            <span className="text-xs text-slate-500">· {src.publisher}</span>
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
