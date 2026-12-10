import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  FileDown,
  Loader2,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { DogProfile, HealthLog, HydrationStatus } from '../types/canine';
import { createDailyHealthLog, deleteHealthLog, signInWithGoogle } from '../firebase';
import { generateVetPdfReport } from '../utils/pdfReport';
import { getTranslations, type AppLanguage } from '../i18n';

type DateRangeKey = '7d' | '30d' | '90d' | 'all';

interface HealthTrendsViewProps {
  user: User | null;
  dogs: DogProfile[];
  selectedDogId: string;
  onSelectDogId: (id: string) => void;
  logs: HealthLog[];
  onNavigateTab: (tab: 'photo' | 'emergency' | 'trends' | 'records') => void;
  language: AppLanguage;
}

export const HealthTrendsView: React.FC<HealthTrendsViewProps> = ({
  user,
  dogs,
  selectedDogId,
  onSelectDogId,
  logs,
  onNavigateTab,
  language,
}) => {
  const t = getTranslations(language);
  const [range, setRange] = useState<DateRangeKey>('30d');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const selectedDog = dogs.find((d) => d.id === selectedDogId) || null;
  const [recordedDate, setRecordedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [comfortScore, setComfortScore] = useState(8);
  const [energyScore, setEnergyScore] = useState(8);
  const [appetiteScore, setAppetiteScore] = useState(8);
  const [hydrationStatus, setHydrationStatus] = useState<HydrationStatus>('normal');
  const [weightKg, setWeightKg] = useState('');
  const [symptomsSummary, setSymptomsSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  const dogLogs = useMemo(() => {
    const filteredByDog = logs.filter((l) => l.dogId === selectedDogId);
    if (range === 'all') return filteredByDog;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    return filteredByDog.filter((l) => l.recordedDate >= cutoffStr);
  }, [logs, selectedDogId, range]);

  const trendSummary = useMemo(() => {
    if (dogLogs.length === 0) return null;
    const latest = dogLogs[dogLogs.length - 1];
    const avgComfort = dogLogs.reduce((acc, l) => acc + l.comfortScore, 0) / dogLogs.length;
    const avgEnergy = dogLogs.reduce((acc, l) => acc + l.energyScore, 0) / dogLogs.length;
    const avgAppetite = dogLogs.reduce((acc, l) => acc + l.appetiteScore, 0) / dogLogs.length;

    let declineAlert: string | null = null;
    if (dogLogs.length >= 4) {
      const recentSlice = dogLogs.slice(-2);
      const baselineSlice = dogLogs.slice(0, -2);
      const recentMean =
        recentSlice.reduce((s, l) => s + (l.comfortScore + l.energyScore + l.appetiteScore) / 3, 0) /
        recentSlice.length;
      const baseMean =
        baselineSlice.reduce((s, l) => s + (l.comfortScore + l.energyScore + l.appetiteScore) / 3, 0) /
        baselineSlice.length;
      if (baseMean - recentMean >= 1.5) {
        declineAlert = `${recentMean.toFixed(1)}/10 vs ${baseMean.toFixed(1)}/10 (${selectedDog?.name || ''})`;
      }
    }

    return {
      latest,
      avgComfort,
      avgEnergy,
      avgAppetite,
      declineAlert,
    };
  }, [dogLogs, selectedDog]);

  const handleSaveCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedDog) return;
    setSaving(true);
    setFormMsg(null);
    try {
      await createDailyHealthLog({
        ownerId: user.uid,
        dogId: selectedDog.id,
        recordedDate,
        comfortScore,
        energyScore,
        appetiteScore,
        hydrationStatus,
        weightKg: weightKg ? Number(weightKg) : selectedDog.weightKg,
        symptomsSummary,
        notes,
      });
      setSymptomsSummary('');
      setNotes('');
      setFormMsg(t.trends.savedCheckinMsg);
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'Unable to save wellness entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportTrendPdf = () => {
    if (!selectedDog || dogLogs.length === 0) return;
    const latest = dogLogs[dogLogs.length - 1];
    generateVetPdfReport({
      analysis: {
        isDogDetected: true,
        triageLevel: trendSummary?.declineAlert ? 'monitor' : 'routine',
        howDogFeels: `${selectedDog.name}: ${t.trends.comfort} ${latest.comfortScore}/10, ${t.trends.energy} ${latest.energyScore}/10, ${t.trends.appetite} ${latest.appetiteScore}/10.`,
        illnessPossibilities: trendSummary?.declineAlert || t.trends.chartSub,
        visualObservations: dogLogs
          .slice(-5)
          .map(
            (l) =>
              `${l.recordedDate}: ${t.trends.comfort} ${l.comfortScore}/10, ${t.trends.energy} ${l.energyScore}/10, ${t.trends.appetite} ${l.appetiteScore}/10${l.symptomsSummary ? ` (${l.symptomsSummary})` : ''}`
          ),
        limitationsFromPhoto: [t.pdf.disclaimer],
        imageQualityStatus: 'clear',
        imageQualityNotes: t.trends.chartTitle,
        actionableDo: [t.trends.checkinSub],
        actionableAvoid: [],
        vetQuestions: [],
        emergencySteps: [],
        suggestedComfortScore: latest.comfortScore,
        suggestedEnergyScore: latest.energyScore,
        suggestedAppetiteScore: latest.appetiteScore,
        verifiedSources: [],
      },
      dog: selectedDog,
      ownerName: user?.displayName || undefined,
      recentLogs: [...dogLogs].reverse(),
      filename: `CaninePulse_Trends_${selectedDog.name}_${range}.pdf`,
      language,
    });
  };

  if (!user) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
        <Activity className="mx-auto h-9 w-9 text-teal-700" />
        <h2 className="font-display mt-4 text-xl font-semibold text-slate-900">
          {t.trends.signInTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
          {t.trends.signInBody}
        </p>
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
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          {t.trends.signInBtn}
        </button>
        {signInError && (
          <p className="mx-auto mt-3 max-w-md text-xs text-rose-700">{signInError}</p>
        )}
      </div>
    );
  }

  if (dogs.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
        <Activity className="mx-auto h-9 w-9 text-teal-700" />
        <h2 className="font-display mt-4 text-xl font-semibold text-slate-900">
          {t.trends.noDogTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">{t.trends.noDogBody}</p>
        <button
          type="button"
          onClick={() => onNavigateTab('records')}
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          {t.trends.createDogBtn}
        </button>
      </div>
    );
  }

  const chartW = 720;
  const chartH = 240;
  const padL = 36;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const getX = (idx: number, total: number) =>
    total <= 1 ? padL + innerW / 2 : padL + (idx / (total - 1)) * innerW;
  const getY = (score: number) => padT + ((10 - score) / 9) * innerH;

  const buildPolyline = (getter: (l: HealthLog) => number) =>
    dogLogs.map((l, idx) => `${getX(idx, dogLogs.length)},${getY(getter(l))}`).join(' ');

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <label htmlFor="trend-dog-select" className="block text-xs font-medium text-slate-500">
              {t.trends.patientLabel}
            </label>
            <select
              id="trend-dog-select"
              value={selectedDogId}
              onChange={(e) => onSelectDogId(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
            >
              {dogs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.breed})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-500">{t.trends.horizonLabel}</span>
            <div className="mt-1 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['7d', '30d', '90d', 'all'] as DateRangeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold uppercase transition-colors whitespace-nowrap ${
                    range === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={dogLogs.length === 0}
          onClick={handleExportTrendPdf}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <FileDown className="h-4 w-4" />
          <span>{t.trends.exportPdfBtn}</span>
        </button>
      </div>

      {trendSummary?.declineAlert && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <TrendingDown className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-display text-sm font-semibold">{t.trends.declineTitle}</p>
            <p className="mt-1 text-sm">{trendSummary.declineAlert}</p>
          </div>
        </div>
      )}

      {trendSummary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{t.trends.avgComfort}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {trendSummary.avgComfort.toFixed(1)}
              <span className="text-sm font-normal text-slate-400"> /10</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{t.trends.avgEnergy}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {trendSummary.avgEnergy.toFixed(1)}
              <span className="text-sm font-normal text-slate-400"> /10</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{t.trends.avgAppetite}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {trendSummary.avgAppetite.toFixed(1)}
              <span className="text-sm font-normal text-slate-400"> /10</span>
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-medium text-slate-500">{t.trends.latestWeight}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {(trendSummary.latest.weightKg ?? selectedDog?.weightKg ?? 0).toFixed(1)}
              <span className="text-sm font-normal text-slate-400"> kg</span>
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {t.trends.chartTitle}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{t.trends.chartSub}</p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" /> {t.trends.comfort}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-sky-600" /> {t.trends.energy}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" /> {t.trends.appetite}
                </span>
              </div>
            </div>

            {dogLogs.length === 0 ? (
              <div className="my-10 text-center">
                <TrendingUp className="mx-auto h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm text-slate-600">{t.trends.noLogs}</p>
              </div>
            ) : (
              <div className="mt-4">
                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="h-60 w-full overflow-visible"
                  role="img"
                  aria-label={t.trends.chartTitle}
                >
                  {[2, 4, 6, 8, 10].map((tick) => {
                    const y = getY(tick);
                    return (
                      <g key={tick}>
                        <line
                          x1={padL}
                          x2={chartW - padR}
                          y1={y}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padL - 8}
                          y={y + 3}
                          textAnchor="end"
                          className="fill-slate-400 font-mono text-[10px]"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {dogLogs.length > 1 && (
                    <>
                      <polyline
                        fill="none"
                        stroke="#0F766E"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                        points={buildPolyline((l) => l.comfortScore)}
                      />
                      <polyline
                        fill="none"
                        stroke="#0284C7"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        points={buildPolyline((l) => l.energyScore)}
                      />
                      <polyline
                        fill="none"
                        stroke="#D97706"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        strokeDasharray="5 3"
                        points={buildPolyline((l) => l.appetiteScore)}
                      />
                    </>
                  )}

                  {dogLogs.map((l, idx) => {
                    const x = getX(idx, dogLogs.length);
                    return (
                      <g
                        key={l.id}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle cx={x} cy={getY(l.comfortScore)} r="4" fill="#0F766E" />
                        <circle cx={x} cy={getY(l.energyScore)} r="3.5" fill="#0284C7" />
                        <circle cx={x} cy={getY(l.appetiteScore)} r="3.5" fill="#D97706" />
                        {(idx === 0 || idx === dogLogs.length - 1 || dogLogs.length <= 7) && (
                          <text
                            x={x}
                            y={chartH - 8}
                            textAnchor="middle"
                            className="fill-slate-500 font-mono text-[10px]"
                          >
                            {l.recordedDate.slice(5)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {hoveredIdx !== null && dogLogs[hoveredIdx] && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-800 tabular-nums">
                    {dogLogs[hoveredIdx].recordedDate} · {t.trends.comfort}{' '}
                    {dogLogs[hoveredIdx].comfortScore}/10 · {t.trends.energy}{' '}
                    {dogLogs[hoveredIdx].energyScore}/10 · {t.trends.appetite}{' '}
                    {dogLogs[hoveredIdx].appetiteScore}/10
                    {dogLogs[hoveredIdx].symptomsSummary
                      ? ` · ${dogLogs[hoveredIdx].symptomsSummary}`
                      : ''}
                  </div>
                )}
              </div>
            )}
          </div>

          {dogLogs.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {t.trends.historyTitle}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="px-5 py-3">{t.trends.colDate}</th>
                      <th className="px-4 py-3 text-right">{t.trends.comfort}</th>
                      <th className="px-4 py-3 text-right">{t.trends.energy}</th>
                      <th className="px-4 py-3 text-right">{t.trends.appetite}</th>
                      <th className="px-4 py-3">{t.trends.colHydration}</th>
                      <th className="px-4 py-3">{t.trends.colNotes}</th>
                      <th className="px-4 py-3 text-right">{t.trends.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...dogLogs].reverse().map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                          {log.recordedDate}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-teal-800 tabular-nums">
                          {log.comfortScore}/10
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-800 tabular-nums">
                          {log.energyScore}/10
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-slate-800 tabular-nums">
                          {log.appetiteScore}/10
                        </td>
                        <td className="px-4 py-3 text-xs capitalize text-slate-600">
                          {log.hydrationStatus}
                        </td>
                        <td className="max-w-[220px] truncate px-4 py-3 text-xs text-slate-600">
                          {log.symptomsSummary || log.notes || '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteHealthLog(log.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                            aria-label={`Delete ${log.recordedDate}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSaveCheckin}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-4"
        >
          <h3 className="font-display text-base font-semibold text-slate-900">
            {t.trends.checkinTitle}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{t.trends.checkinSub}</p>

          <div className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.trends.dateLabel}</label>
                <input
                  type="date"
                  required
                  value={recordedDate}
                  onChange={(e) => setRecordedDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">{t.trends.weightLabel}</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="150"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder={String(selectedDog?.weightKg || '')}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 tabular-nums"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.trends.comfort}</span>
                <span className="font-mono tabular-nums text-teal-800">{comfortScore}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={comfortScore}
                onChange={(e) => setComfortScore(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.trends.energy}</span>
                <span className="font-mono tabular-nums text-sky-700">{energyScore}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={energyScore}
                onChange={(e) => setEnergyScore(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-600"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>{t.trends.appetite}</span>
                <span className="font-mono tabular-nums text-amber-700">{appetiteScore}/10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={appetiteScore}
                onChange={(e) => setAppetiteScore(Number(e.target.value))}
                className="mt-1.5 w-full accent-amber-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.trends.hydrationLabel}</label>
              <select
                value={hydrationStatus}
                onChange={(e) => setHydrationStatus(e.target.value as HydrationStatus)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="normal">{t.trends.hydrationNormal}</option>
                <option value="reduced">{t.trends.hydrationReduced}</option>
                <option value="excessive">{t.trends.hydrationExcessive}</option>
                <option value="unknown">{t.trends.hydrationUnknown}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.trends.symptomsLabel}</label>
              <input
                type="text"
                maxLength={280}
                value={symptomsSummary}
                onChange={(e) => setSymptomsSummary(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">{t.trends.notesLabel}</label>
              <textarea
                rows={2}
                maxLength={750}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            {formMsg && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-teal-800">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{formMsg}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span>{t.trends.saveCheckinBtn}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
