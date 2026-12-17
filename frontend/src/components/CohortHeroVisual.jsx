import { ArrowRight, ShieldAlert, TrendingUp, Sparkles } from "lucide-react";
import { CAT, LABELS } from "./ui";

export default function CohortHeroVisual({ data, onSimulator, onSeed }) {
  const total = data?.total || 0;
  const dist = data?.distribution || { Excellent: 0, Good: 0, Average: 0, "At Risk": 0 };

  return (
    <div className="card-subtle relative overflow-hidden p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Live Cohort Telemetry
          </span>
          <h3 className="mt-0.5 text-lg font-semibold text-[var(--ink)]">
            {total > 0 ? `${total} Students Monitored` : "Interactive Risk Breakdown"}
          </h3>
        </div>
        <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)]">
          RF · 300 Trees
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {LABELS.map((label) => {
          const count = dist[label] || 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : { Excellent: 18, Good: 31, Average: 34, "At Risk": 17 }[label];
          const isPreview = total === 0;
          return (
            <div key={label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-[var(--ink)]">
                  <span className="h-2 w-2 rounded-full" style={{ background: CAT[label] }} />
                  {label}
                </span>
                <span className="font-mono text-[var(--ink-secondary)]">
                  {isPreview ? `~${pct}% baseline` : `${count} (${pct}%)`}
                </span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, background: CAT[label], opacity: isPreview ? 0.45 : 1 }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-4">
        <div className="rounded-xl bg-[var(--bg-surface)] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <ShieldAlert size={14} className="text-rose-500" />
            Flagged Queue
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--ink)]">
            {total > 0 ? data.needs_support : "Ready"}
          </div>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] p-3">
          <div className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <TrendingUp size={14} className="text-emerald-600" />
            Top Driver
          </div>
          <div className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">Marks (49.9%)</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {total === 0 && onSeed ? (
          <button className="btn btn-primary w-full !text-xs" onClick={onSeed}>
            <Sparkles size={14} />
            Load 16 Sample Students Now
          </button>
        ) : (
          <button className="btn btn-soft w-full !text-xs" onClick={onSimulator}>
            Simulate Intervention Path
            <ArrowRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
