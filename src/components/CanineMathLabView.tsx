import React, { useEffect, useMemo, useState } from 'react';
import type { DogProfile, HealthLog } from '../types/canine';
import { getTranslations, type AppLanguage } from '../i18n';

interface CanineMathLabViewProps {
  selectedDog: DogProfile | null;
  dogs: DogProfile[];
  selectedDogId: string;
  onSelectDogId: (id: string) => void;
  logs: HealthLog[];
  language: AppLanguage;
}

type TrendMetricKey = 'comfortScore' | 'energyScore' | 'appetiteScore';

const SAMPLE_SERIES: Array<{ label: string; comfortScore: number; energyScore: number; appetiteScore: number }> = [
  { label: 'D1', comfortScore: 9, energyScore: 8, appetiteScore: 9 },
  { label: 'D2', comfortScore: 8, energyScore: 8, appetiteScore: 8 },
  { label: 'D3', comfortScore: 8, energyScore: 7, appetiteScore: 8 },
  { label: 'D4', comfortScore: 7, energyScore: 7, appetiteScore: 7 },
  { label: 'D5', comfortScore: 7, energyScore: 6, appetiteScore: 7 },
  { label: 'D6', comfortScore: 6, energyScore: 6, appetiteScore: 6 },
  { label: 'D7', comfortScore: 6, energyScore: 5, appetiteScore: 6 },
];

export const CanineMathLabView: React.FC<CanineMathLabViewProps> = ({
  selectedDog,
  dogs,
  selectedDogId,
  onSelectDogId,
  logs,
  language,
}) => {
  const t = getTranslations(language);

  // Model 1: Allometric Scaling
  const [weightKg, setWeightKg] = useState<number>(() => selectedDog?.weightKg || 14);
  const [activityFactor, setActivityFactor] = useState<number>(1.6);

  // Model 2: Epigenetic Age
  const [dogAgeYears, setDogAgeYears] = useState<number>(() => selectedDog?.ageYears || 4);

  // Model 3: Linear Regression metric
  const [regMetric, setRegMetric] = useState<TrendMetricKey>('comfortScore');

  // Model 4: Image Luminance & Gamma simulator
  const [rgbR, setRgbR] = useState<number>(72);
  const [rgbG, setRgbG] = useState<number>(64);
  const [rgbB, setRgbB] = useState<number>(52);
  const [gamma, setGamma] = useState<number>(0.72);

  useEffect(() => {
    if (selectedDog) {
      if (selectedDog.weightKg > 0) setWeightKg(selectedDog.weightKg);
      if (selectedDog.ageYears > 0) setDogAgeYears(selectedDog.ageYears);
    }
  }, [selectedDog]);

  // Calculations for Model 1 (Kleiber's Law)
  const rer = useMemo(() => 70 * Math.pow(Math.max(0.5, weightKg), 0.75), [weightKg]);
  const mer = useMemo(() => rer * activityFactor, [rer, activityFactor]);
  const waterMinMl = useMemo(() => Math.round(50 * weightKg), [weightKg]);
  const waterMaxMl = useMemo(() => Math.round(70 * weightKg), [weightKg]);

  // Calculations for Model 2 (Epigenetic ln curve)
  const safeAge = Math.max(0.25, dogAgeYears);
  const lnAge = Math.log(safeAge);
  const epiHumanAge = 16 * lnAge + 31;
  const linearMythAge = 7 * safeAge;

  // Calculations for Model 3 (Least-Squares Linear Regression)
  const regressionStats = useMemo(() => {
    const dogLogs = logs.filter((l) => l.dogId === selectedDogId);
    const useReal = dogLogs.length >= 2;
    const points = useReal
      ? dogLogs.slice(-14).map((l, idx) => ({
          x: idx + 1,
          label: l.recordedDate.slice(5),
          y: l[regMetric],
        }))
      : SAMPLE_SERIES.map((s, idx) => ({
          x: idx + 1,
          label: s.label,
          y: s[regMetric],
        }));

    const n = points.length;
    const meanX = points.reduce((acc, p) => acc + p.x, 0) / n;
    const meanY = points.reduce((acc, p) => acc + p.y, 0) / n;

    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const p of points) {
      const dx = p.x - meanX;
      const dy = p.y - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }

    const slope = sxx > 0 ? sxy / sxx : 0;
    const intercept = meanY - slope * meanX;
    const stdDev = n > 1 ? Math.sqrt(syy / (n - 1)) : 0;

    let ssRes = 0;
    for (const p of points) {
      const yHat = slope * p.x + intercept;
      ssRes += (p.y - yHat) ** 2;
    }
    const r2 = syy > 0 ? Math.max(0, 1 - ssRes / syy) : 1;

    return { useReal, points, meanY, stdDev, slope, intercept, r2 };
  }, [logs, selectedDogId, regMetric]);

  // Calculations for Model 4 (Digital Image Math)
  const luminance = 0.299 * rgbR + 0.587 * rgbG + 0.114 * rgbB;
  const normalizedLum = luminance / 255;
  const gammaLum = Math.pow(Math.min(1, Math.max(0, normalizedLum)), gamma) * 255;

  // SVG Helpers: Model 1 (Allometric curve 1..60 kg)
  const m1W = 540;
  const m1H = 210;
  const m1Pad = { l: 46, r: 18, t: 16, b: 30 };
  const m1InnerW = m1W - m1Pad.l - m1Pad.r;
  const m1InnerH = m1H - m1Pad.t - m1Pad.b;
  const maxWChart = 60;
  const maxKcalRef = 70 * maxWChart; // 4200 kcal linear ceiling
  const xM1 = (w: number) => m1Pad.l + (Math.min(maxWChart, w) / maxWChart) * m1InnerW;
  const yM1 = (kcal: number) => m1Pad.t + (1 - Math.min(maxKcalRef, kcal) / maxKcalRef) * m1InnerH;

  const powerPath = useMemo(() => {
    const pts: string[] = [];
    for (let w = 1; w <= maxWChart; w += 2) {
      pts.push(`${xM1(w)},${yM1(70 * Math.pow(w, 0.75))}`);
    }
    pts.push(`${xM1(maxWChart)},${yM1(70 * Math.pow(maxWChart, 0.75))}`);
    return pts.join(' ');
  }, []);

  // SVG Helpers: Model 2 (Epigenetic age 0.5..18 yrs)
  const m2W = 540;
  const m2H = 210;
  const m2Pad = { l: 42, r: 18, t: 16, b: 30 };
  const m2InnerW = m2W - m2Pad.l - m2Pad.r;
  const m2InnerH = m2H - m2Pad.t - m2Pad.b;
  const maxAgeChart = 18;
  const maxHumanRef = 130;
  const xM2 = (age: number) => m2Pad.l + (Math.min(maxAgeChart, age) / maxAgeChart) * m2InnerW;
  const yM2 = (hAge: number) => m2Pad.t + (1 - Math.max(0, Math.min(maxHumanRef, hAge)) / maxHumanRef) * m2InnerH;

  const epiPath = useMemo(() => {
    const pts: string[] = [];
    for (let a = 0.25; a <= maxAgeChart; a += 0.5) {
      pts.push(`${xM2(a)},${yM2(16 * Math.log(a) + 31)}`);
    }
    return pts.join(' ');
  }, []);

  // SVG Helpers: Model 3 (Least-Squares Scatter + Line)
  const m3W = 620;
  const m3H = 220;
  const m3Pad = { l: 36, r: 20, t: 16, b: 32 };
  const m3InnerW = m3W - m3Pad.l - m3Pad.r;
  const m3InnerH = m3H - m3Pad.t - m3Pad.b;
  const totalPts = regressionStats.points.length;
  const xM3 = (idx: number) =>
    totalPts <= 1 ? m3Pad.l + m3InnerW / 2 : m3Pad.l + (idx / (totalPts - 1)) * m3InnerW;
  const yM3 = (score: number) => m3Pad.t + ((10 - Math.min(10, Math.max(1, score))) / 9) * m3InnerH;

  const regStartY = regressionStats.slope * 1 + regressionStats.intercept;
  const regEndY = regressionStats.slope * totalPts + regressionStats.intercept;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <p className="text-xs font-medium tracking-wide text-teal-700">{t.math.kicker}</p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
              {t.math.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{t.math.body}</p>
          </div>

          {dogs.length > 0 ? (
            <div className="min-w-[230px]">
              <label htmlFor="math-dog-select" className="block text-xs font-medium text-slate-600">
                {t.math.syncedWithDog}
              </label>
              <select
                id="math-dog-select"
                value={selectedDogId}
                onChange={(e) => onSelectDogId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {dogs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.weightKg} kg · {d.ageYears} {t.math.yearsUnit})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-500">{t.math.customMode}</p>
          )}
        </div>
      </section>

      {/* 01. Kleiber Allometric Scaling & Hydration */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{t.math.sec1Title}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.math.sec1Sub}</p>
          </div>

          <div className="space-y-4 border-t border-slate-200 pt-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="math-weight">{t.math.weightLabel}</label>
                <span className="font-mono font-semibold text-teal-800 tabular-nums">
                  {weightKg.toFixed(1)} kg
                </span>
              </div>
              <input
                id="math-weight"
                type="range"
                min="1"
                max="60"
                step="0.5"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="mt-2 w-full accent-teal-700"
              />
            </div>

            <div>
              <label htmlFor="math-factor" className="block text-xs font-medium text-slate-700">
                {t.math.factorLabel}
              </label>
              <select
                id="math-factor"
                value={activityFactor}
                onChange={(e) => setActivityFactor(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              >
                {t.math.factors.map((f) => (
                  <option key={f.id} value={f.k}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4 font-mono text-xs text-slate-700 tabular-nums">
            <p>
              RER = 70 × ({weightKg.toFixed(1)})<sup>0.75</sup> ={' '}
              <strong className="text-slate-900">{Math.round(rer)} kcal/d</strong>
            </p>
            <p>
              MER = {activityFactor.toFixed(1)} × {Math.round(rer)} ={' '}
              <strong className="text-teal-800">{Math.round(mer)} kcal/d</strong>
            </p>
            <p>
              H₂O = [50, 70] × {weightKg.toFixed(1)} ={' '}
              <strong className="text-sky-800">
                {waterMinMl}–{waterMaxMl} mL/d
              </strong>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
            <div>
              <p className="text-xs text-slate-500">{t.math.rerLabel}</p>
              <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {Math.round(rer)} <span className="text-xs font-normal text-slate-500">kcal</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.math.merLabel}</p>
              <p className="mt-1 font-mono text-lg font-semibold text-teal-800 tabular-nums">
                {Math.round(mer)} <span className="text-xs font-normal text-slate-500">kcal</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.math.hydrationLabel}</p>
              <p className="mt-1 font-mono text-lg font-semibold text-sky-800 tabular-nums">
                {(waterMinMl / 1000).toFixed(1)}–{(waterMaxMl / 1000).toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">L</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" />
              {t.math.allometricLegendPower}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-400" />
              {t.math.allometricLegendLinear}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${m1W} ${m1H}`}
            className="mt-3 w-full overflow-visible"
            role="img"
            aria-label={t.math.sec1Title}
          >
            {[1000, 2000, 3000, 4000].map((val) => {
              const y = yM1(val);
              return (
                <g key={val}>
                  <line x1={m1Pad.l} x2={m1W - m1Pad.r} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={m1Pad.l - 6} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[10px]">
                    {val}
                  </text>
                </g>
              );
            })}
            {[10, 20, 30, 40, 50, 60].map((w) => (
              <text
                key={w}
                x={xM1(w)}
                y={m1H - 8}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {w}kg
              </text>
            ))}

            {/* Linear reference */}
            <line
              x1={xM1(1)}
              y1={yM1(70)}
              x2={xM1(60)}
              y2={yM1(4200)}
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            {/* Sublinear Kleiber curve */}
            <polyline fill="none" stroke="#0F766E" strokeWidth="2.75" points={powerPath} />
            {/* Active dog marker */}
            <circle cx={xM1(weightKg)} cy={yM1(rer)} r="5.5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
          </svg>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">{t.math.sublinearNote}</p>
        </div>
      </section>

      {/* 02. Logarithmic Canine Epigenetic Age Model */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{t.math.sec2Title}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.math.sec2Sub}</p>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <label htmlFor="math-age">{t.math.ageLabel}</label>
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                {safeAge.toFixed(1)} {t.math.yearsUnit}
              </span>
            </div>
            <input
              id="math-age"
              type="range"
              min="0.5"
              max="18"
              step="0.5"
              value={safeAge}
              onChange={(e) => setDogAgeYears(Number(e.target.value))}
              className="mt-2 w-full accent-teal-700"
            />
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-4 font-mono text-xs text-slate-700 tabular-nums">
            <p>ln({safeAge.toFixed(1)}) = {lnAge.toFixed(4)}</p>
            <p>
              y = 16 × ({lnAge.toFixed(4)}) + 31 ={' '}
              <strong className="text-teal-800">{epiHumanAge.toFixed(1)} {t.math.yearsUnit}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-slate-200 pt-4">
            <div>
              <p className="text-xs text-slate-500">{t.math.epiResultLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-teal-800 tabular-nums">
                {epiHumanAge.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-500">{t.math.yearsUnit}</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t.math.linearMythLabel}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-500 tabular-nums">
                {linearMythAge.toFixed(1)}{' '}
                <span className="text-xs font-normal text-slate-400">{t.math.yearsUnit}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-700" />
              {t.math.epiLegendLog}
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
              {t.math.epiLegendLinear}
            </span>
          </div>

          <svg
            viewBox={`0 0 ${m2W} ${m2H}`}
            className="mt-3 w-full overflow-visible"
            role="img"
            aria-label={t.math.sec2Title}
          >
            {[20, 40, 60, 80, 100, 120].map((h) => {
              const y = yM2(h);
              return (
                <g key={h}>
                  <line x1={m2Pad.l} x2={m2W - m2Pad.r} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                  <text x={m2Pad.l - 6} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[10px]">
                    {h}
                  </text>
                </g>
              );
            })}
            {[2, 4, 6, 8, 10, 12, 14, 16, 18].map((a) => (
              <text
                key={a}
                x={xM2(a)}
                y={m2H - 8}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {a}y
              </text>
            ))}

            <line
              x1={xM2(0.5)}
              y1={yM2(3.5)}
              x2={xM2(18)}
              y2={yM2(126)}
              stroke="#F59E0B"
              strokeWidth="1.75"
              strokeDasharray="5 4"
            />
            <polyline fill="none" stroke="#0F766E" strokeWidth="2.75" points={epiPath} />
            <circle cx={xM2(safeAge)} cy={yM2(epiHumanAge)} r="5.5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
          </svg>
        </div>
      </section>

      {/* 03. Least-Squares Linear Regression on Health Trends */}
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{t.math.sec3Title}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.math.sec3Sub}</p>
            <p className="mt-1.5 text-xs font-medium text-teal-800">
              {regressionStats.useReal
                ? `${t.math.usingRealLogs} ${selectedDog?.name || ''}`
                : t.math.usingSampleLogs}
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(
              [
                ['comfortScore', t.trends.comfort],
                ['energyScore', t.trends.energy],
                ['appetiteScore', t.trends.appetite],
              ] as Array<[TrendMetricKey, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRegMetric(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  regMetric === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-y border-slate-200 py-5 sm:grid-cols-5">
          <div>
            <p className="text-xs text-slate-500">{t.math.meanLabel}</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {regressionStats.meanY.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t.math.stdDevLabel}</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {regressionStats.stdDev.toFixed(2)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t.math.slopeLabel}</p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                regressionStats.slope < -0.15
                  ? 'text-rose-700'
                  : regressionStats.slope > 0.15
                  ? 'text-teal-800'
                  : 'text-slate-900'
              }`}
            >
              {regressionStats.slope >= 0 ? '+' : ''}
              {regressionStats.slope.toFixed(3)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{t.math.r2Label}</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
              {regressionStats.r2.toFixed(3)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-500">{t.math.equationLabel}</p>
            <p className="mt-1 font-mono text-sm font-semibold text-teal-800 tabular-nums">
              ŷ = {regressionStats.slope.toFixed(2)}x {regressionStats.intercept >= 0 ? '+' : '−'}{' '}
              {Math.abs(regressionStats.intercept).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <svg
              viewBox={`0 0 ${m3W} ${m3H}`}
              className="w-full overflow-visible"
              role="img"
              aria-label={t.math.sec3Title}
            >
              {[2, 4, 6, 8, 10].map((tick) => {
                const y = yM3(tick);
                return (
                  <g key={tick}>
                    <line x1={m3Pad.l} x2={m3W - m3Pad.r} y1={y} y2={y} stroke="#E2E8F0" strokeDasharray="3 3" />
                    <text x={m3Pad.l - 6} y={y + 3} textAnchor="end" className="fill-slate-400 font-mono text-[10px]">
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Fitted Least-Squares Line */}
              <line
                x1={xM3(0)}
                y1={yM3(regStartY)}
                x2={xM3(totalPts - 1)}
                y2={yM3(regEndY)}
                stroke="#0F766E"
                strokeWidth="2.5"
              />

              {/* Residual verticals + data points */}
              {regressionStats.points.map((pt, idx) => {
                const cx = xM3(idx);
                const cy = yM3(pt.y);
                const yHat = yM3(regressionStats.slope * pt.x + regressionStats.intercept);
                return (
                  <g key={idx}>
                    <line x1={cx} x2={cx} y1={cy} y2={yHat} stroke="#94A3B8" strokeWidth="1" strokeDasharray="2 2" />
                    <circle cx={cx} cy={cy} r="4.5" fill="#0F172A" />
                    <text x={cx} y={m3H - 8} textAnchor="middle" className="fill-slate-500 font-mono text-[10px]">
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-col justify-center space-y-3 border-t border-slate-200 pt-4 text-xs text-slate-600 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <p className="font-mono text-slate-800">m = Σ(xᵢ − x̄)(yᵢ − ȳ) / Σ(xᵢ − x̄)²</p>
            <p className="font-mono text-slate-800">s = √[ Σ(yᵢ − ȳ)² / (n − 1) ]</p>
            <p className="text-sm font-medium text-slate-900">
              {regressionStats.slope < -0.15
                ? t.math.trendDeclining
                : regressionStats.slope > 0.15
                ? t.math.trendImproving
                : t.math.trendStable}
            </p>
          </div>
        </div>
      </section>

      {/* 04. Digital Image Luminance, Gamma & Laplacian Math */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">{t.math.sec4Title}</h2>
            <p className="mt-1 text-sm text-slate-600">{t.math.sec4Sub}</p>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>{t.math.redLabel}</span>
                <span className="font-mono tabular-nums">{rgbR}</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgbR}
                onChange={(e) => setRgbR(Number(e.target.value))}
                className="mt-1 w-full accent-rose-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>{t.math.greenLabel}</span>
                <span className="font-mono tabular-nums">{rgbG}</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgbG}
                onChange={(e) => setRgbG(Number(e.target.value))}
                className="mt-1 w-full accent-teal-700"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>{t.math.blueLabel}</span>
                <span className="font-mono tabular-nums">{rgbB}</span>
              </div>
              <input
                type="range"
                min="0"
                max="255"
                value={rgbB}
                onChange={(e) => setRgbB(Number(e.target.value))}
                className="mt-1 w-full accent-sky-600"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-700">
                <span>{t.math.gammaLabel}</span>
                <span className="font-mono tabular-nums">{gamma.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="1.5"
                step="0.02"
                value={gamma}
                onChange={(e) => setGamma(Number(e.target.value))}
                className="mt-1 w-full accent-slate-800"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-4 border-t border-slate-200 pt-4 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="space-y-2 font-mono text-xs text-slate-700 tabular-nums">
            <p>
              L = 0.299({rgbR}) + 0.587({rgbG}) + 0.114({rgbB}) ={' '}
              <strong className="text-slate-900">{luminance.toFixed(1)} / 255</strong>
            </p>
            <p>
              I&apos; = 255 × ({normalizedLum.toFixed(3)})<sup>{gamma.toFixed(2)}</sup> ={' '}
              <strong className="text-teal-800">{gammaLum.toFixed(1)} / 255</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">{t.math.luminanceOut}</p>
              <div className="mt-2 flex items-center gap-3">
                <svg
                  viewBox="0 0 36 36"
                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-300"
                  aria-hidden="true"
                >
                  <rect width="36" height="36" fill={`rgb(${rgbR}, ${rgbG}, ${rgbB})`} />
                </svg>
                <span className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {Math.round(luminance)}
                </span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">{t.math.gammaOut}</p>
              <div className="mt-2 flex items-center gap-3">
                <svg
                  viewBox="0 0 36 36"
                  className="h-9 w-9 shrink-0 rounded-lg border border-slate-300"
                  aria-hidden="true"
                >
                  <rect
                    width="36"
                    height="36"
                    fill={`rgb(${Math.round(Math.pow(rgbR / 255, gamma) * 255)}, ${Math.round(
                      Math.pow(rgbG / 255, gamma) * 255
                    )}, ${Math.round(Math.pow(rgbB / 255, gamma) * 255)})`}
                  />
                </svg>
                <span className="font-mono text-lg font-semibold text-teal-800 tabular-nums">
                  {Math.round(gammaLum)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-500">{t.math.laplacianExplain}</p>
        </div>
      </section>
    </div>
  );
};
