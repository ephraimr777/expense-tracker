import { Activity, ChevronDown, ChevronUp, Info, ShieldCheck } from "lucide-react";
import { useState } from "react";

export default function HealthScoreCard({ healthScore }) {
  const [showMethod, setShowMethod] = useState(false);

  if (!healthScore) return null;

  if (!healthScore.hasEnoughData) {
    return (
      <div className="card">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Financial Health Score
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {healthScore.summary}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Insufficient Data
          </span>
        </div>
      </div>
    );
  }

  const score = healthScore.score ?? 0;
  const ringColor =
    score >= 75
      ? "text-emerald-600 dark:text-emerald-400 border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
      : score >= 50
      ? "text-amber-600 dark:text-amber-400 border-amber-500 bg-amber-50 dark:bg-amber-950/40"
      : "text-rose-600 dark:text-rose-400 border-rose-500 bg-rose-50 dark:bg-rose-950/40";

  return (
    <div className="card space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 ${ringColor}`}
          >
            <span className="text-2xl font-extrabold leading-none">{score}</span>
            <span className="text-[11px] font-semibold opacity-80">/ 100</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Financial Health Score
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {healthScore.grade} · {healthScore.statusLabel}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {healthScore.summary}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowMethod((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 self-start sm:self-center shrink-0"
        >
          <Info className="w-3.5 h-3.5" />
          How it&apos;s calculated
          {showMethod ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* 4 Weighted Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {healthScore.pillars.map((pillar) => (
          <div
            key={pillar.key}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {pillar.name}
              </span>
              <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                {pillar.score}/{pillar.maxScore}
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all"
                style={{ width: `${Math.min(100, pillar.percentage)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              {pillar.explanation}
            </p>
          </div>
        ))}
      </div>

      {healthScore.recommendations?.length > 0 ? (
        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
          <p className="text-xs text-emerald-900 dark:text-emerald-200">
            <span className="font-semibold">Actionable Focus:</span>{" "}
            {healthScore.recommendations[0]}
          </p>
        </div>
      ) : null}

      {showMethod ? (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Transparent Scoring Methodology (100 Points Total)
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {healthScore.methodology.map((item) => (
              <li key={item.name} className="text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {item.name} ({item.maxPoints} pts):
                </span>{" "}
                {item.description}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
