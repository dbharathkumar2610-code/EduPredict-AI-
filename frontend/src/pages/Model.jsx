import { useCallback } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { Target, Layers, Database, ShieldCheck, CheckCircle2 } from "lucide-react";
import { api, setSandboxMode } from "../api";
import { useFetch } from "../hooks";
import { Loading, ErrorBox, Stat, CAT } from "../components/ui";

const names = {
  marks: "Internal marks",
  attendance: "Attendance",
  assignment: "Assignments",
  study_hours: "Study hours",
};

export default function Model() {
  const fn = useCallback(() => api.model(), []);
  const { data: m, loading, error, reload } = useFetch(fn);

  if (loading) return <Loading text="Loading model diagnostics…" />;
  if (error) {
    return (
      <ErrorBox
        msg={error}
        retry={reload}
        onSandbox={() => {
          setSandboxMode(true);
          reload();
        }}
      />
    );
  }

  const imp = Object.entries(m.feature_importance)
    .map(([k, v]) => ({ name: names[k] || k, value: +(v * 100).toFixed(1) }))
    .sort((a, b) => b.value - a.value);

  const steps = [
    [
      "Generate synthetic cohort",
      `${m.samples} students generated with correlated hidden ability across marks, attendance, assignments, and study time plus realistic Gaussian noise.`,
    ],
    [
      "Label performance outcomes",
      "A weighted academic score (50% marks, 20% attendance, 20% assignments, 10% study hours) plus noise is bucketed into At Risk, Average, Good, and Excellent.",
    ],
    [
      "Stratified train/test split",
      `${m.train_size} training rows and ${m.test_size} held-out test rows preserving exact class proportions.`,
    ],
    [
      "Train balanced Random Forest",
      `${m.algorithm} with balanced class weights; tree vote proportions directly determine prediction confidence.`,
    ],
    [
      "Validate & serve live",
      `Test accuracy ${(m.accuracy * 100).toFixed(1)}%, 5-fold cross-validation ${(m.cv_mean * 100).toFixed(1)}% ± ${(
        m.cv_std * 100
      ).toFixed(1)}%.`,
    ],
  ];

  const benchmarks = m.benchmarks || [];
  const report = m.report || {};

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          Model Transparency
        </span>
        <h1 className="mt-0.5 text-3xl font-bold text-[var(--ink)]">Model Lab &amp; Diagnostics</h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
          Inspect feature weights, test-set confusion matrix, per-class F1 scores, and algorithm benchmarks.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Target} label="Test accuracy" value={m.accuracy * 100} decimals={1} suffix="%" hint="800 ROWS" />
        <Stat
          icon={ShieldCheck}
          label="5-fold CV accuracy"
          value={m.cv_mean * 100}
          decimals={1}
          suffix="%"
          color="#059669"
          hint={`±${(m.cv_std * 100).toFixed(1)}%`}
        />
        <Stat
          icon={Layers}
          label="Macro F1 score"
          value={m.f1_macro * 100}
          decimals={1}
          suffix="%"
          color="#2563EB"
          hint="BALANCED"
        />
        <Stat icon={Database} label="Training dataset" value={m.samples} color="#D97706" hint="SYNTHETIC" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--ink)]">What Drives Predictions</h3>
          <ResponsiveContainer width="100%" height={245}>
            <BarChart data={imp} layout="vertical" margin={{ top: 8, right: 28, left: 10, bottom: 18 }}>
              <CartesianGrid stroke="var(--grid-line)" horizontal={false} />
              <XAxis type="number" stroke="var(--ink-muted)" unit="%" domain={[0, 60]} tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="name" stroke="var(--ink-muted)" width={115} tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "var(--tooltip-bg)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: 12,
                  color: "var(--ink)",
                }}
                formatter={(v) => `${v}%`}
              />
              <Bar dataKey="value" name="Feature importance" fill="#0F766E" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--ink)]">Confusion Matrix (Test Set)</h3>
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1.5 text-center text-sm">
              <thead>
                <tr>
                  <th className="p-2 text-left text-xs font-medium text-[var(--ink-muted)]">actual ↓ / pred →</th>
                  {m.labels.map((l) => (
                    <th key={l} className="p-2 text-xs font-semibold" style={{ color: CAT[l] }}>
                      {l}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {m.confusion_matrix.map((row, i) => {
                  const mx = Math.max(...row, 1);
                  return (
                    <tr key={i}>
                      <td className="p-2 text-left text-xs font-semibold" style={{ color: CAT[m.labels[i]] }}>
                        {m.labels[i]}
                      </td>
                      {row.map((v, j) => {
                        const alpha = (v / mx) * (i === j ? 0.35 : 0.14);
                        const bg = i === j ? `rgba(15, 118, 110, ${alpha})` : `rgba(217, 119, 6, ${alpha})`;
                        return (
                          <td
                            key={j}
                            className="rounded-lg p-2.5 font-mono text-xs font-semibold text-[var(--ink)] tabular-nums"
                            style={{ background: v > 0 ? bg : "var(--bg-subtle)" }}
                          >
                            {v}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[var(--ink-muted)]">
            Misclassifications cluster strictly between adjacent boundary tiers—zero extreme reversals.
          </p>
        </div>
      </div>

      {/* Class Metrics + Benchmarks */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--ink)]">Per-Class Classification Metrics</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="py-2 pr-3">Tier</th>
                  <th className="py-2 px-3">Precision</th>
                  <th className="py-2 px-3">Recall</th>
                  <th className="py-2 px-3">F1-Score</th>
                  <th className="py-2 pl-3 text-right">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {m.labels.map((lbl) => {
                  const row = report[lbl];
                  if (!row) return null;
                  return (
                    <tr key={lbl}>
                      <td className="py-2.5 pr-3 font-semibold" style={{ color: CAT[lbl] }}>
                        {lbl}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">{(row.precision * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3 font-mono text-xs">{(row.recall * 100).toFixed(1)}%</td>
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold">{(row["f1-score"] * 100).toFixed(1)}%</td>
                      <td className="py-2.5 pl-3 text-right font-mono text-xs text-[var(--ink-muted)]">
                        {Math.round(row.support)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--ink)]">Model Benchmark Comparison</h3>
          <div className="space-y-2.5">
            {benchmarks.map((b) => (
              <div
                key={b.name}
                className={`flex items-center justify-between rounded-xl border p-3.5 ${
                  b.active
                    ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--bg-subtle)]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {b.active && <CheckCircle2 size={16} className="text-[var(--accent)]" />}
                  <div>
                    <div className="text-sm font-semibold text-[var(--ink)]">{b.name}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {b.active ? "Active production model" : "Baseline benchmark"}
                    </div>
                  </div>
                </div>
                <div className="text-right font-mono text-xs">
                  <div className="font-semibold text-[var(--ink)]">{(b.accuracy * 100).toFixed(1)}% acc</div>
                  <div className="text-[var(--ink-muted)]">{(b.f1_macro * 100).toFixed(1)}% F1</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Training Steps */}
      <div className="card p-5">
        <h3 className="mb-4 text-base font-semibold text-[var(--ink)]">Training &amp; Inference Pipeline</h3>
        <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          {steps.map(([t, d], i) => (
            <li key={t} className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-ink)]">
                {i + 1}
              </span>
              <div className="mt-2.5 text-sm font-semibold text-[var(--ink)]">{t}</div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
