import { useCallback, useMemo, useState } from "react";
import { LifeBuoy, SlidersHorizontal, Eye, MessageSquare, CheckCircle2, ShieldAlert } from "lucide-react";
import { api, setSandboxMode } from "../api";
import { useFetch } from "../hooks";
import {
  Badge,
  SupportBadge,
  StatusPill,
  StudentDossierModal,
  Empty,
  Loading,
  ErrorBox,
  INTERVENTION_STATUSES,
} from "../components/ui";

export default function Support({ toast, openSimulator }) {
  const fn = useCallback(() => api.students(), []);
  const { data, loading, error, reload } = useFetch(fn);

  const [tierFilter, setTierFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sel, setSel] = useState(null);

  const flagged = useMemo(
    () =>
      (data || [])
        .filter((s) => s.support)
        .sort(
          (a, b) =>
            (a.support === "Critical" ? -1 : 1) - (b.support === "Critical" ? -1 : 1) ||
            b.confidence - a.confidence
        ),
    [data]
  );

  const visible = useMemo(
    () =>
      flagged.filter(
        (s) =>
          (tierFilter === "All" || s.support === tierFilter) &&
          (statusFilter === "All" || (s.intervention_status || "Open") === statusFilter)
      ),
    [flagged, tierFilter, statusFilter]
  );

  const criticalCount = flagged.filter((s) => s.support === "Critical").length;
  const watchCount = flagged.filter((s) => s.support === "Watch").length;
  const resolvedCount = flagged.filter((s) => s.intervention_status === "Resolved").length;

  const riskSignals = (s) => {
    const out = [];
    if (s.attendance < 75) out.push(`Attend ${s.attendance}%`);
    if (s.marks < 50) out.push(`Marks ${s.marks}%`);
    if (s.assignment < 50) out.push(`Assign ${s.assignment}%`);
    if (s.study_hours < 2) out.push(`Study ${s.study_hours}h`);
    return out;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Early-Warning Triage
          </span>
          <h1 className="mt-0.5 text-3xl font-bold text-[var(--ink)]">Academic Support Hub</h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--ink-secondary)]">
            <strong>Critical</strong> = predicted At Risk. <strong>Watch</strong> = predicted Average with two or more
            warning thresholds (attendance &lt; 75%, marks &lt; 50%, assignments &lt; 50%, or study &lt; 2 h/day).
          </p>
        </div>
      </div>

      {data && flagged.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="card flex items-center justify-between p-4">
            <div>
              <div className="text-xs font-medium text-[var(--ink-muted)]">Critical Queue</div>
              <div className="mt-1 font-mono text-2xl font-bold text-rose-500">{criticalCount}</div>
            </div>
            <ShieldAlert size={22} className="text-rose-500" />
          </div>
          <div className="card flex items-center justify-between p-4">
            <div>
              <div className="text-xs font-medium text-[var(--ink-muted)]">Watch Queue</div>
              <div className="mt-1 font-mono text-2xl font-bold text-amber-500">{watchCount}</div>
            </div>
            <LifeBuoy size={22} className="text-amber-500" />
          </div>
          <div className="card flex items-center justify-between p-4">
            <div>
              <div className="text-xs font-medium text-[var(--ink-muted)]">Resolved Cases</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-600">{resolvedCount}</div>
            </div>
            <CheckCircle2 size={22} className="text-emerald-600" />
          </div>
        </div>
      )}

      {flagged.length > 0 && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex flex-wrap gap-1.5">
            {["All", "Critical", "Watch"].map((t) => (
              <button
                key={t}
                onClick={() => setTierFilter(t)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  tierFilter === t
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                {t === "All" ? `All Flagged (${flagged.length})` : t}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <span>Status:</span>
            <select
              className="field !w-auto !py-1.5 !text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              {INTERVENTION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {loading && <Loading text="Analyzing support queue…" />}
      {error && (
        <ErrorBox
          msg={error}
          retry={reload}
          onSandbox={() => {
            setSandboxMode(true);
            reload();
          }}
        />
      )}

      {data && data.length === 0 && (
        <Empty
          title="No students to review"
          hint="Add students or import a CSV roster in Cohort first, then flagged cases appear here automatically."
        />
      )}
      {data && data.length > 0 && flagged.length === 0 && (
        <Empty title="Entire cohort is on track" hint="No students currently trigger Critical or Watch criteria." />
      )}
      {data && flagged.length > 0 && visible.length === 0 && (
        <Empty title="No matching interventions" hint="Clear your Critical/Watch or Status filter." />
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((s) => {
          const signals = riskSignals(s);
          return (
            <div key={s.id} className="card flex flex-col justify-between p-5 transition hover:-translate-y-0.5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--ink)]">{s.name}</div>
                    <div className="font-mono text-xs text-[var(--ink-muted)]">{s.roll_no || "No roll number"}</div>
                  </div>
                  <Badge label={s.prediction} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <SupportBadge support={s.support} />
                  <StatusPill status={s.intervention_status || "Open"} />
                  {s.notes_count > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ink-muted)]">
                      <MessageSquare size={12} />
                      {s.notes_count}
                    </span>
                  )}
                </div>

                <div className="mt-3.5 grid grid-cols-4 gap-2 text-center">
                  {[
                    ["Marks", `${Number(s.marks).toFixed(0)}%`],
                    ["Attend.", `${Number(s.attendance).toFixed(0)}%`],
                    ["Assign.", `${Number(s.assignment).toFixed(0)}%`],
                    ["Study", `${Number(s.study_hours).toFixed(1)}h`],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-[var(--bg-subtle)] px-1.5 py-2">
                      <div className="font-mono text-xs font-bold text-[var(--ink)]">{v}</div>
                      <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">{l}</div>
                    </div>
                  ))}
                </div>

                {signals.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {signals.map((sig) => (
                      <span
                        key={sig}
                        className="rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] font-medium text-rose-600 dark:text-rose-300"
                      >
                        {sig}
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink)]">Top action:</span>{" "}
                  {s.recommendations?.[0]?.title || "Review student indicators"}
                </p>
              </div>

              <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-3">
                <button className="btn btn-ghost flex-1 !py-1.5 !text-xs" onClick={() => setSel(s)}>
                  <Eye size={14} />
                  Open Dossier
                </button>
                <button className="btn btn-soft flex-1 !py-1.5 !text-xs" onClick={() => openSimulator(s)}>
                  <SlidersHorizontal size={14} />
                  Simulate Fix
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <StudentDossierModal
        student={sel}
        open={Boolean(sel)}
        onClose={() => setSel(null)}
        onSimulate={openSimulator}
        onUpdated={reload}
        toast={toast}
      />
    </div>
  );
}
