import { useCallback, useState } from "react";
import {
  Users,
  AlertTriangle,
  TrendingUp,
  CalendarCheck,
  Sparkles,
  SlidersHorizontal,
  ArrowRight,
  Eye,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ScatterChart,
  Scatter,
  Legend,
} from "recharts";
import { api, setSandboxMode } from "../api";
import { useFetch } from "../hooks";
import CohortHeroVisual from "../components/CohortHeroVisual";
import {
  Stat,
  Badge,
  CAT,
  LABELS,
  Loading,
  ErrorBox,
  Empty,
  StudentDossierModal,
  StatusPill,
} from "../components/ui";

const tooltipStyle = {
  contentStyle: {
    background: "var(--tooltip-bg)",
    border: "1px solid var(--border-strong)",
    borderRadius: "12px",
    color: "var(--ink)",
    fontSize: "12px",
    boxShadow: "var(--shadow-card)",
  },
  itemStyle: { color: "var(--ink)" },
};

export default function Dashboard({ go, toast, openSimulator }) {
  const fn = useCallback(() => api.stats(), []);
  const { data, loading, error, reload } = useFetch(fn);
  const [dossier, setDossier] = useState(null);

  const seed = async () => {
    try {
      await api.seed();
      toast("Added 16 sample students");
      reload();
    } catch (e) {
      toast(e.message, true);
    }
  };

  const bottlenecks = data?.bottlenecks || {
    low_attendance: 0,
    low_marks: 0,
    low_assignments: 0,
    low_study_hours: 0,
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero */}
      <section className="card p-6 sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-1 font-mono text-xs font-medium text-[var(--accent)]">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              Academic Early-Warning Intelligence
            </div>
            <h1 className="mt-4 text-3xl font-bold leading-[1.12] text-[var(--ink)] sm:text-5xl">
              Spot risk early. <span className="text-[var(--accent)]">Model the path</span> back.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)]">
              ScholarPulse AI evaluates internal marks, attendance, assignment completion, and daily study habits with a
              Random Forest classifier—then simulates exact recovery targets before final exams arrive.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn btn-primary" onClick={() => openSimulator(null)}>
                <SlidersHorizontal size={16} />
                Open What-If Lab
              </button>
              <button className="btn btn-ghost" onClick={() => go("students")}>
                Explore Cohort
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <CohortHeroVisual data={data} onSimulator={() => openSimulator(null)} onSeed={seed} />
          </div>
        </div>
      </section>

      {loading && <Loading text="Loading cohort analytics…" />}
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

      {data && data.total === 0 && (
        <Empty
          title="No students tracked yet"
          hint="Load 16 sample records, add a student manually, or import a CSV roster in Cohort to unlock live telemetry."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <button className="btn btn-primary" onClick={seed}>
                <Sparkles size={16} />
                Load 16 Sample Students
              </button>
              <button className="btn btn-ghost" onClick={() => go("students")}>
                Go to Cohort Import
              </button>
            </div>
          }
        />
      )}

      {data && data.total > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Users} label="Students tracked" value={data.total} hint="COHORT" />
            <Stat
              icon={AlertTriangle}
              label="Flagged for support"
              value={data.needs_support}
              color="#E11D48"
              hint="CRITICAL + WATCH"
            />
            <Stat
              icon={TrendingUp}
              label="Cohort avg marks"
              value={data.averages.marks}
              decimals={1}
              suffix="%"
              color="#2563EB"
              hint="INTERNAL"
            />
            <Stat
              icon={CalendarCheck}
              label="Cohort avg attendance"
              value={data.averages.attendance}
              decimals={1}
              suffix="%"
              color="#059669"
              hint="PRESENCE"
            />
          </div>

          {/* Risk Bottlenecks Strip */}
          {data.needs_support > 0 && (
            <div className="card p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Primary Flagged-Student Bottlenecks
                </h2>
                <button
                  onClick={() => go("support")}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Open Support Queue ({data.needs_support}) →
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["Attendance < 75%", bottlenecks.low_attendance, "#E11D48"],
                  ["Internal Marks < 50%", bottlenecks.low_marks, "#D97706"],
                  ["Assignments < 50%", bottlenecks.low_assignments, "#2563EB"],
                  ["Study Hours < 2 h/d", bottlenecks.low_study_hours, "#0F766E"],
                ].map(([label, count, color]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-3.5 py-2.5"
                  >
                    <span className="text-xs font-medium text-[var(--ink-secondary)]">{label}</span>
                    <span className="font-mono text-sm font-bold" style={{ color }}>
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Charts Row 1 */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="card p-5">
              <h3 className="mb-2 text-base font-semibold text-[var(--ink)]">Performance Mix</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={LABELS.map((l) => ({ name: l, value: data.distribution[l] || 0 }))}
                    dataKey="value"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {LABELS.map((l) => (
                      <Cell key={l} fill={CAT[l]} />
                    ))}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-5 lg:col-span-2">
              <h3 className="mb-2 text-base font-semibold text-[var(--ink)]">
                Average Indicators by Predicted Tier
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={data.by_category} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid stroke="var(--grid-line)" vertical={false} />
                  <XAxis dataKey="category" stroke="var(--ink-muted)" tick={{ fontSize: 12 }} />
                  <YAxis stroke="var(--ink-muted)" domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip {...tooltipStyle} cursor={{ fill: "var(--accent-soft)" }} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="marks" name="Marks %" fill="#0F766E" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="attendance" name="Attendance %" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="assignment" name="Assignments %" fill="#D97706" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="card p-5 lg:col-span-3">
              <h3 className="mb-2 text-base font-semibold text-[var(--ink)]">
                Marks vs. Daily Study Hours
              </h3>
              <ResponsiveContainer width="100%" height={265}>
                <ScatterChart margin={{ top: 8, right: 16, left: -10, bottom: 8 }}>
                  <CartesianGrid stroke="var(--grid-line)" />
                  <XAxis
                    type="number"
                    dataKey="study_hours"
                    name="Study hours"
                    unit="h"
                    stroke="var(--ink-muted)"
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="marks"
                    name="Marks"
                    unit="%"
                    stroke="var(--ink-muted)"
                    domain={[0, 100]}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip {...tooltipStyle} cursor={{ strokeDasharray: "3 3" }} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  {LABELS.map((l) => (
                    <Scatter
                      key={l}
                      name={l}
                      data={data.scatter.filter((s) => s.category === l)}
                      fill={CAT[l]}
                    />
                  ))}
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-5 lg:col-span-2">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold text-[var(--ink)]">Recent Evaluations</h3>
                <button
                  onClick={() => go("students")}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  View all →
                </button>
              </div>
              <ul className="divide-y divide-[var(--border)]">
                {data.recent.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--ink)]">{s.name}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                        <span className="font-mono">{Math.round(s.confidence * 100)}% conf.</span>
                        <StatusPill status={s.intervention_status || "Open"} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge label={s.prediction} />
                      <button
                        className="rounded-lg p-1.5 text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                        title="Simulate What-If"
                        aria-label={`Simulate ${s.name}`}
                        onClick={() => openSimulator(s)}
                      >
                        <SlidersHorizontal size={14} />
                      </button>
                      <button
                        className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                        title="Open Dossier"
                        aria-label={`View ${s.name}`}
                        onClick={() => setDossier(s)}
                      >
                        <Eye size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}

      <StudentDossierModal
        student={dossier}
        open={Boolean(dossier)}
        onClose={() => setDossier(null)}
        onSimulate={openSimulator}
        onUpdated={reload}
        toast={toast}
      />
    </div>
  );
}
