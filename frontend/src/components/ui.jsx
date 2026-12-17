import { useEffect, useState } from "react";
import { animate, motion, AnimatePresence } from "framer-motion";
import {
  X,
  Inbox,
  Loader2,
  SlidersHorizontal,
  Printer,
  MessageSquarePlus,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from "lucide-react";
import { api } from "../api";

export const CAT = {
  Excellent: "#059669",
  Good: "#2563EB",
  Average: "#D97706",
  "At Risk": "#E11D48",
};

export const LABELS = ["Excellent", "Good", "Average", "At Risk"];
export const INTERVENTION_STATUSES = ["Open", "In Progress", "Monitoring", "Resolved"];

export const STATUS_COLORS = {
  Open: "#E11D48",
  "In Progress": "#2563EB",
  Monitoring: "#D97706",
  Resolved: "#059669",
};

export const Badge = ({ label }) => {
  const color = CAT[label] || "#64748b";
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{
        background: `${color}18`,
        color,
        border: `1px solid ${color}40`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
};

export const SupportBadge = ({ support }) => {
  if (!support) return null;
  const isCritical = support === "Critical";
  const color = isCritical ? "#E11D48" : "#D97706";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{
        background: `${color}16`,
        color,
        border: `1px solid ${color}38`,
      }}
    >
      <ShieldAlert size={12} />
      {support}
    </span>
  );
};

export const StatusPill = ({ status = "Open" }) => {
  const color = STATUS_COLORS[status] || "#64748b";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
      style={{
        background: `${color}14`,
        color,
        border: `1px solid ${color}33`,
      }}
    >
      {status === "Resolved" ? <CheckCircle2 size={11} /> : <Clock size={11} />}
      {status}
    </span>
  );
};

export function CountUp({ value, decimals = 0, suffix = "" }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, Number(value) || 0, { duration: 0.75, onUpdate: setV });
    return () => c.stop();
  }, [value]);
  return (
    <>
      {v.toFixed(decimals)}
      {suffix}
    </>
  );
}

export const Stat = ({ icon: Icon, label, value, decimals, suffix, color = "var(--accent)", hint }) => (
  <div className="card p-5 transition hover:-translate-y-0.5">
    <div className="flex items-start justify-between">
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ background: color.startsWith("var") ? "var(--accent-soft)" : `${color}18`, color }}
      >
        <Icon size={20} />
      </div>
      {hint && <span className="font-mono text-[11px] text-[var(--ink-muted)]">{hint}</span>}
    </div>
    <div className="mt-4 font-mono text-3xl font-semibold tracking-tight text-[var(--ink)]">
      <CountUp value={value} decimals={decimals} suffix={suffix} />
    </div>
    <div className="mt-1 text-sm text-[var(--ink-secondary)]">{label}</div>
  </div>
);

export const Empty = ({ title, hint, action }) => (
  <div className="card flex flex-col items-center px-6 py-14 text-center">
    <div className="mb-4 rounded-2xl bg-[var(--accent-soft)] p-4 text-[var(--accent)]">
      <Inbox size={30} />
    </div>
    <h3 className="text-lg font-semibold text-[var(--ink)]">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-[var(--ink-secondary)]">{hint}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Loading = ({ text = "Loading cohort intelligence…" }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-2.5 text-sm text-[var(--ink-secondary)]">
      <Loader2 className="animate-spin text-[var(--accent)]" size={18} />
      <span>{text}</span>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-32" />
      ))}
    </div>
    <div className="skeleton h-64" />
  </div>
);

export const ErrorBox = ({ msg, retry, onSandbox }) => (
  <div className="card border-rose-500/30 p-6 text-center">
    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
      <AlertCircle size={22} />
    </div>
    <p className="font-medium text-[var(--ink)]">{msg}</p>
    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
      If the free-tier ML API is waking from sleep, retry in a moment or switch to Instant Local Sandbox.
    </p>
    <div className="mt-4 flex flex-wrap justify-center gap-2.5">
      {retry && (
        <button className="btn btn-primary" onClick={retry}>
          Retry Live API
        </button>
      )}
      {onSandbox && (
        <button className="btn btn-ghost" onClick={onSandbox}>
          <Sparkles size={15} />
          Use Instant Sandbox
        </button>
      )}
    </div>
  </div>
);

export function Modal({ open, onClose, title, maxWidth = "max-w-2xl", children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm no-print"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={`card max-h-[90vh] w-full ${maxWidth} overflow-y-auto p-6`}
            initial={{ scale: 0.96, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 14 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3.5">
              <h2 className="text-xl font-semibold text-[var(--ink)]">{title}</h2>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--ink-secondary)] transition hover:bg-[var(--bg-subtle)] hover:text-[var(--ink)]"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const FIELDS = [
  { k: "marks", label: "Internal marks (%)", max: 100, step: 0.5 },
  { k: "attendance", label: "Attendance (%)", max: 100, step: 0.5 },
  { k: "assignment", label: "Assignment score (%)", max: 100, step: 0.5 },
  { k: "study_hours", label: "Study hours per day", max: 16, step: 0.5 },
];

export function validate(f, needName) {
  if (needName && !f.name?.trim()) return "Enter the student's name.";
  for (const x of FIELDS) {
    const v = Number(f[x.k]);
    if (f[x.k] === "" || Number.isNaN(v)) return `${x.label} must be a number.`;
    if (v < 0 || v > x.max) return `${x.label} must be between 0 and ${x.max}.`;
  }
  return null;
}

export function StudentForm({ initial, onSubmit, busy, submitLabel, withName = true }) {
  const [f, setF] = useState({
    name: "",
    roll_no: "",
    marks: 60,
    attendance: 80,
    assignment: 65,
    study_hours: 3,
    ...initial,
  });
  const [err, setErr] = useState("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    const m = validate(f, withName);
    if (m) return setErr(m);
    setErr("");
    onSubmit({
      ...f,
      marks: Number(f.marks),
      attendance: Number(f.attendance),
      assignment: Number(f.assignment),
      study_hours: Number(f.study_hours),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {withName && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-[var(--ink)]">
            Full name
            <input
              className="field mt-1.5"
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Meera Nair"
            />
          </label>
          <label className="block text-sm font-medium text-[var(--ink)]">
            Roll number (optional)
            <input
              className="field mt-1.5 font-mono"
              value={f.roll_no}
              onChange={(e) => set("roll_no", e.target.value)}
              placeholder="e.g. CS2025014"
            />
          </label>
        </div>
      )}
      {FIELDS.map((x) => (
        <div key={x.k} className="rounded-xl bg-[var(--bg-subtle)] p-3.5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-[var(--ink)]">{x.label}</span>
            <input
              type="number"
              min="0"
              max={x.max}
              step={x.step}
              className="field !w-24 !py-1 text-right font-mono"
              value={f[x.k]}
              onChange={(e) => set(x.k, e.target.value)}
              aria-label={x.label}
            />
          </div>
          <input
            type="range"
            min="0"
            max={x.max}
            step={x.step}
            value={f[x.k] === "" ? 0 : f[x.k]}
            onChange={(e) => set(x.k, e.target.value)}
          />
        </div>
      ))}
      {err && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-sm text-rose-600 dark:text-rose-300" role="alert">
          {err}
        </p>
      )}
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy && <Loader2 size={16} className="animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}

export function ResultPanel({ r, compact = false }) {
  const pct = Math.round((r.confidence || 0) * 100);
  const C = 2 * Math.PI * 48;
  const color = CAT[r.prediction] || "#64748b";
  const pc = { high: "#E11D48", medium: "#D97706", low: "#059669" };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-5">
        <svg width="118" height="118" viewBox="0 0 118 118" aria-label={`Confidence ${pct}%`}>
          <circle cx="59" cy="59" r="48" fill="none" stroke="var(--ring-track)" strokeWidth="10" />
          <motion.circle
            cx="59"
            cy="59"
            r="48"
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={C}
            initial={{ strokeDashoffset: C }}
            animate={{ strokeDashoffset: C * (1 - (r.confidence || 0)) }}
            transition={{ duration: 0.7 }}
            transform="rotate(-90 59 59)"
          />
          <text
            x="59"
            y="65"
            textAnchor="middle"
            fill="var(--ink)"
            fontSize="22"
            fontWeight="700"
            fontFamily="JetBrains Mono"
          >
            {pct}%
          </text>
        </svg>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Predicted Outcome
          </div>
          <div className="my-1 font-display text-3xl font-bold" style={{ color }}>
            {r.prediction}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[var(--ink-secondary)]">
              Confidence: <span className="font-mono font-semibold">{((r.confidence || 0) * 100).toFixed(1)}%</span>
            </span>
            {r.support && <SupportBadge support={r.support} />}
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {LABELS.map((l) => {
          const val = (r.probabilities?.[l] || 0) * 100;
          return (
            <div key={l} className="flex items-center gap-3 text-xs sm:text-sm">
              <span className="w-20 font-medium text-[var(--ink-secondary)]">{l}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: CAT[l] }}
                  initial={{ width: 0 }}
                  animate={{ width: `${val}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <span className="w-12 text-right font-mono tabular-nums text-[var(--ink-secondary)]">
                {val.toFixed(1)}%
              </span>
            </div>
          );
        })}
      </div>

      {!compact && r.recommendations && (
        <div>
          <h3 className="mb-2.5 text-sm font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Personalised Action Plan
          </h3>
          <div className="space-y-2">
            {r.recommendations.map((x, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-subtle)] p-3"
                style={{ borderLeft: `4px solid ${pc[x.priority] || "#64748b"}` }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--ink)]">{x.title}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ background: `${pc[x.priority]}18`, color: pc[x.priority] }}
                  >
                    {x.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{x.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentDossierModal({ student, open, onClose, onSimulate, onUpdated, toast }) {
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState("");
  const [author, setAuthor] = useState("Academic Advisor");
  const [status, setStatus] = useState(student?.intervention_status || "Open");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (!open || !student) return;
    setStatus(student.intervention_status || "Open");
    setNoteText("");
    api
      .getNotes(student.id)
      .then(setNotes)
      .catch(() => setNotes([]));
  }, [open, student]);

  if (!student) return null;

  const handleStatusChange = async (newStatus) => {
    setStatus(newStatus);
    try {
      await api.updateStatus(student.id, newStatus);
      toast(`Status updated to ${newStatus}`);
      onUpdated?.();
    } catch (e) {
      toast(e.message, true);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const created = await api.addNote(student.id, { author, note: noteText.trim(), status });
      setNotes((prev) => [created, ...prev]);
      setNoteText("");
      toast("Advisor check-in logged");
      onUpdated?.();
    } catch (err) {
      toast(err.message, true);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`${student.name} ${student.roll_no ? `(${student.roll_no})` : ""}`} maxWidth="max-w-3xl">
      <div className="print-sheet space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--bg-subtle)] p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge label={student.prediction} />
            <SupportBadge support={student.support} />
            <StatusPill status={status} />
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            {onSimulate && (
              <button
                className="btn btn-soft !py-1.5 !text-xs"
                onClick={() => {
                  onClose();
                  onSimulate(student);
                }}
              >
                <SlidersHorizontal size={14} />
                Open in What-If Lab
              </button>
            )}
            <button className="btn btn-ghost !py-1.5 !text-xs" onClick={() => window.print()}>
              <Printer size={14} />
              Print Report Card
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Internal Marks", `${student.marks}%`, student.marks < 50],
            ["Attendance", `${student.attendance}%`, student.attendance < 75],
            ["Assignments", `${student.assignment}%`, student.assignment < 50],
            ["Study Hours", `${student.study_hours} h/d`, student.study_hours < 2],
          ].map(([label, val, warn]) => (
            <div key={label} className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-3">
              <div className="text-xs text-[var(--ink-muted)]">{label}</div>
              <div className={`mt-1 font-mono text-xl font-semibold ${warn ? "text-rose-500" : "text-[var(--ink)]"}`}>
                {val}
              </div>
            </div>
          ))}
        </div>

        <ResultPanel r={student} />

        <div className="border-t border-[var(--border)] pt-5 no-print">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Mentor Intervention Log
            </h3>
            <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              Status:
              <select
                className="field !w-auto !py-1 !text-xs"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
              >
                {INTERVENTION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <form onSubmit={handleAddNote} className="space-y-2.5 rounded-xl bg-[var(--bg-subtle)] p-3.5">
            <div className="flex flex-wrap gap-2">
              <input
                className="field !w-44 !py-1.5 !text-xs"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Advisor name"
              />
              <input
                className="field flex-1 !py-1.5 !text-xs"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Log check-in summary, parent call, or target agreed with student…"
              />
              <button className="btn btn-primary !py-1.5 !text-xs" disabled={savingNote || !noteText.trim()}>
                <MessageSquarePlus size={14} />
                Log Check-In
              </button>
            </div>
          </form>

          {notes.length > 0 ? (
            <div className="mt-3 space-y-2">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-[var(--border)] p-3 text-xs">
                  <div className="flex items-center justify-between text-[var(--ink-muted)]">
                    <span className="font-semibold text-[var(--ink)]">{n.author}</span>
                    <span className="font-mono">{new Date(n.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--ink-secondary)]">{n.note}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-[var(--ink-muted)]">No check-in notes logged yet for this student.</p>
          )}
        </div>
      </div>
    </Modal>
  );
}
