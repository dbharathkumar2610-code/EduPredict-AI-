import { useCallback, useEffect, useState } from "react";
import {
  SlidersHorizontal,
  Sparkles,
  RotateCcw,
  Save,
  ArrowRight,
  Target,
  Loader2,
  UserCheck,
  MessageSquarePlus,
  CheckCircle2,
} from "lucide-react";
import { api, setSandboxMode } from "../api";
import { FEATURES, LIMITS, TIER_ORDER } from "../mlFallback";
import { Badge, CAT, LABELS, ResultPanel } from "../components/ui";

const DEFAULT_BASE = { marks: 52, attendance: 70, assignment: 56, study_hours: 2 };

export default function Simulator({ toast, simTarget, setSimTarget, go }) {
  const [cohort, setCohort] = useState([]);
  const [selectedId, setSelectedId] = useState("custom");
  const [baseline, setBaseline] = useState(DEFAULT_BASE);
  const [simulated, setSimulated] = useState(DEFAULT_BASE);
  const [targetTier, setTargetTier] = useState("Good");
  const [simData, setSimData] = useState(null);
  const [busy, setBusy] = useState(false);

  const [newName, setNewName] = useState("");
  const [newRoll, setNewRoll] = useState("");
  const [saving, setSaving] = useState(false);

  const runSimulation = useCallback(
    async (baseObj, simObj, desiredTier) => {
      setBusy(true);
      try {
        const res = await api.simulate({
          baseline: baseObj,
          simulated: simObj,
          target_tier: desiredTier,
        });
        setSimData(res);
      } catch (e) {
        toast(e.message, true);
      } finally {
        setBusy(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    api
      .students()
      .then((rows) => setCohort(rows))
      .catch(() => setCohort([]));
  }, []);

  useEffect(() => {
    if (simTarget) {
      const baseObj = {
        marks: Number(simTarget.marks),
        attendance: Number(simTarget.attendance),
        assignment: Number(simTarget.assignment),
        study_hours: Number(simTarget.study_hours),
      };
      const autoTarget =
        simTarget.prediction === "At Risk" ? "Average" : simTarget.prediction === "Average" ? "Good" : "Excellent";
      setSelectedId(String(simTarget.id));
      setBaseline(baseObj);
      setSimulated(baseObj);
      setTargetTier(autoTarget);
      runSimulation(baseObj, baseObj, autoTarget);
    } else {
      runSimulation(DEFAULT_BASE, DEFAULT_BASE, "Good");
    }
  }, [simTarget, runSimulation]);

  const handleSelectStudent = (val) => {
    setSelectedId(val);
    if (val === "custom") {
      setSimTarget?.(null);
      setBaseline(DEFAULT_BASE);
      setSimulated(DEFAULT_BASE);
      setTargetTier("Good");
      runSimulation(DEFAULT_BASE, DEFAULT_BASE, "Good");
      return;
    }
    const found = cohort.find((s) => String(s.id) === val);
    if (found) {
      setSimTarget?.(found);
      const baseObj = {
        marks: Number(found.marks),
        attendance: Number(found.attendance),
        assignment: Number(found.assignment),
        study_hours: Number(found.study_hours),
      };
      const autoTarget =
        found.prediction === "At Risk" ? "Average" : found.prediction === "Average" ? "Good" : "Excellent";
      setBaseline(baseObj);
      setSimulated(baseObj);
      setTargetTier(autoTarget);
      runSimulation(baseObj, baseObj, autoTarget);
    }
  };

  const handleField = (k, val) => {
    const num = val === "" ? 0 : Number(val);
    setSimulated((prev) => ({ ...prev, [k]: num }));
  };

  const handleApplyPlan = (plan) => {
    if (!plan?.achievable || !plan.metrics) return;
    setSimulated(plan.metrics);
    runSimulation(baseline, plan.metrics, targetTier);
    toast(`Applied shortest path to ${plan.target_tier}`);
  };

  const handleReset = () => {
    setSimulated(baseline);
    runSimulation(baseline, baseline, targetTier);
  };

  const handleSaveNew = async () => {
    if (!newName.trim()) return toast("Enter a student name to save.", true);
    setSaving(true);
    try {
      await api.add({
        name: newName.trim(),
        roll_no: newRoll.trim(),
        ...simulated,
      });
      toast("Saved simulated profile to Cohort");
      setNewName("");
      setNewRoll("");
      const updated = await api.students();
      setCohort(updated);
    } catch (e) {
      toast(e.message, true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMentorPlan = async () => {
    if (selectedId === "custom") return;
    const sid = Number(selectedId);
    const changes = FEATURES.map((k) => {
      const diff = Number((simulated[k] - baseline[k]).toFixed(1));
      if (diff === 0) return null;
      const sign = diff > 0 ? `+${diff}` : `${diff}`;
      return `${k.replace("_", " ")} ${sign}`;
    })
      .filter(Boolean)
      .join(", ");
    if (!changes) return toast("Adjust at least one slider before logging a target plan.", true);
    setSaving(true);
    try {
      await api.addNote(sid, {
        author: "What-If Studio",
        status: "In Progress",
        note: `Target intervention plan (${changes}) → projected ${simData?.simulated?.prediction} (${Math.round(
          (simData?.simulated?.confidence || 0) * 100
        )}% confidence).`,
      });
      toast("Target plan logged to student's Mentor Dossier");
    } catch (e) {
      toast(e.message, true);
    } finally {
      setSaving(false);
    }
  };

  const selectedStudent = cohort.find((s) => String(s.id) === selectedId);
  const baseTier = simData?.baseline?.prediction;
  const simTier = simData?.simulated?.prediction;
  const shift = baseTier && simTier ? TIER_ORDER[simTier] - TIER_ORDER[baseTier] : 0;
  const plan = simData?.target_plan;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Interactive Decision Studio
          </span>
          <h1 className="mt-1 text-3xl font-bold text-[var(--ink)]">What-If Intervention Lab</h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Test realistic attendance, marks, assignment, and study-hour improvements against the Random Forest model.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]">
            <UserCheck size={14} className="text-[var(--accent)]" />
            <span>Source:</span>
            <select
              className="bg-transparent font-semibold text-[var(--ink)] outline-none"
              value={selectedId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              aria-label="Load existing student or custom scenario"
            >
              <option value="custom">Custom Baseline</option>
              {cohort.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name} ({s.prediction})
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-ghost !py-2 !text-xs" onClick={handleReset}>
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      {/* Goal-Seek Strip */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Target size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">Shortest Path Goal-Seek</h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Ask the ML model for the lowest-effort metric gains needed to lift the student into a target tier.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {["Average", "Good", "Excellent"].map((tier) => (
              <button
                key={tier}
                onClick={() => {
                  setTargetTier(tier);
                  runSimulation(baseline, simulated, tier);
                }}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  targetTier === tier
                    ? "border-transparent bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                }`}
              >
                Reach {tier}
              </button>
            ))}
          </div>
        </div>

        {plan && !busy && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] px-4 py-3">
            {plan.already_met ? (
              <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={16} />
                <span>
                  Baseline already meets or exceeds <strong>{plan.target_tier}</strong>. Try targeting a higher tier!
                </span>
              </div>
            ) : plan.achievable ? (
              <>
                <div className="space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Recommended Minimum Plan to Reach {plan.target_tier}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {FEATURES.map((k) => {
                      const diff = Number((plan.metrics[k] - baseline[k]).toFixed(1));
                      if (diff <= 0) return null;
                      const unit = k === "study_hours" ? "h/d" : "%";
                      return (
                        <span
                          key={k}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono font-medium text-[var(--ink)]"
                        >
                          {k.replace("_", " ")}: {baseline[k]}
                          {unit} → {plan.metrics[k]}
                          {unit} (<span className="text-emerald-600">+{diff}</span>)
                        </span>
                      );
                    })}
                  </div>
                </div>
                <button className="btn btn-primary !py-2 !text-xs" onClick={() => handleApplyPlan(plan)}>
                  <Sparkles size={14} />
                  Apply Target Plan
                </button>
              </>
            ) : (
              <div className="text-xs text-[var(--ink-secondary)]">
                No single-step plan found within standard bounds for <strong>{plan.target_tier}</strong>. Adjust sliders manually to explore.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Sliders */}
        <div className="card p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--ink)]">
              <SlidersHorizontal size={18} className="text-[var(--accent)]" />
              Adjust Target Indicators
            </h2>
            {selectedStudent && <Badge label={selectedStudent.prediction} />}
          </div>

          <div className="space-y-4">
            {FEATURES.map((k) => {
              const meta = LIMITS[k];
              const diff = Number((simulated[k] - baseline[k]).toFixed(1));
              const unit = k === "study_hours" ? "h" : "%";
              return (
                <div key={k} className="rounded-xl bg-[var(--bg-subtle)] p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[var(--ink)]">{meta.label}</div>
                      <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                        Baseline: {baseline[k]}
                        {unit}
                        {diff !== 0 && (
                          <span className={`ml-2 font-semibold ${diff > 0 ? "text-emerald-600" : "text-rose-500"}`}>
                            ({diff > 0 ? `+${diff}` : diff}
                            {unit})
                          </span>
                        )}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={meta.min}
                      max={meta.max}
                      step={meta.step}
                      value={simulated[k]}
                      onChange={(e) => handleField(k, e.target.value)}
                      className="field !w-24 !py-1 text-right font-mono"
                      aria-label={`Simulated ${meta.label}`}
                    />
                  </div>
                  <input
                    type="range"
                    min={meta.min}
                    max={meta.max}
                    step={meta.step}
                    value={simulated[k]}
                    onChange={(e) => handleField(k, e.target.value)}
                  />
                </div>
              );
            })}

            <button
              className="btn btn-primary w-full"
              disabled={busy}
              onClick={() => runSimulation(baseline, simulated, targetTier)}
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {busy ? "Evaluating Random Forest…" : "Evaluate What-If Scenario"}
            </button>
          </div>

          {/* Save Footer */}
          <div className="mt-6 border-t border-[var(--border)] pt-5">
            {selectedStudent ? (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Save Intervention Plan for {selectedStudent.name}
                </div>
                <button
                  className="btn btn-soft w-full"
                  disabled={saving || busy}
                  onClick={handleSaveMentorPlan}
                >
                  <MessageSquarePlus size={15} />
                  Log Target Plan to Mentor Dossier
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Save Simulated Student to Cohort
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    className="field"
                    placeholder="Full name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                  <input
                    className="field font-mono"
                    placeholder="Roll no (optional)"
                    value={newRoll}
                    onChange={(e) => setNewRoll(e.target.value)}
                  />
                </div>
                <button className="btn btn-ghost w-full" disabled={saving || busy} onClick={handleSaveNew}>
                  <Save size={15} />
                  Save Student Record
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Baseline vs Simulated Comparison */}
        <div className="space-y-5 lg:col-span-7">
          {busy && !simData && (
            <div className="card flex min-h-[360px] items-center justify-center gap-3 text-sm text-[var(--ink-secondary)]">
              <Loader2 className="animate-spin text-[var(--accent)]" size={20} />
              Running ML simulation…
            </div>
          )}

          {!simData && !busy && (
            <div className="card p-6 text-center text-sm text-[var(--ink-secondary)]">
              Unable to load prediction.{" "}
              <button
                className="font-semibold text-[var(--accent)] underline"
                onClick={() => {
                  setSandboxMode(true);
                  runSimulation(baseline, simulated, targetTier);
                }}
              >
                Switch to Instant Sandbox
              </button>
            </div>
          )}

          {simData && (
            <>
              {/* Shift Summary Banner */}
              <div className="card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Outcome Shift
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                      <Badge label={simData.baseline.prediction} />
                      <ArrowRight size={16} className="text-[var(--ink-muted)]" />
                      <Badge label={simData.simulated.prediction} />
                      {shift > 0 && (
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          +{shift} tier{shift > 1 ? "s" : ""} improved
                        </span>
                      )}
                      {shift < 0 && (
                        <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {shift} tier regression
                        </span>
                      )}
                      {shift === 0 && (
                        <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs text-[var(--ink-secondary)]">
                          Same tier ·{" "}
                          {(
                            (simData.simulated.confidence - simData.baseline.confidence) *
                            100
                          ).toFixed(1)}
                          % confidence shift
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {LABELS.map((t) => {
                      const active = t === simData.simulated.prediction;
                      return (
                        <span
                          key={t}
                          className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                            active ? "text-white" : "bg-[var(--bg-subtle)] text-[var(--ink-muted)]"
                          }`}
                          style={active ? { background: CAT[t] } : undefined}
                        >
                          {t}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Two-column Result Comparison */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="card p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Baseline Profile
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-secondary)]">Current</span>
                  </div>
                  <ResultPanel r={simData.baseline} compact />
                </div>

                <div className="card border-[var(--accent)]/40 p-5">
                  <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Simulated Outcome
                    </span>
                    <span className="font-mono text-xs text-[var(--ink-secondary)]">Target</span>
                  </div>
                  <ResultPanel r={simData.simulated} compact />
                </div>
              </div>

              {/* Action Plan for Simulated Target */}
              <div className="card p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-semibold text-[var(--ink)]">
                    Action Plan for Simulated Trajectory
                  </h3>
                  <button
                    className="text-xs font-semibold text-[var(--accent)] hover:underline"
                    onClick={() => go("students")}
                  >
                    Back to Cohort →
                  </button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {simData.simulated.recommendations.map((rec, i) => (
                    <div key={i} className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3.5">
                      <div className="text-sm font-semibold text-[var(--ink)]">{rec.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{rec.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
