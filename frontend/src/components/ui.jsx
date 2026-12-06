import { useEffect, useState } from "react";
import { animate, motion, AnimatePresence } from "framer-motion";
import { X, Inbox, Loader2 } from "lucide-react";

export const CAT = { Excellent: "#34d399", Good: "#38bdf8", Average: "#fbbf24", "At Risk": "#fb7185" };
export const LABELS = ["Excellent", "Good", "Average", "At Risk"];

export const Badge = ({ label }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
        style={{ background: CAT[label] + "22", color: CAT[label], border: `1px solid ${CAT[label]}55` }}>
    <span className="h-1.5 w-1.5 rounded-full" style={{ background: CAT[label] }} />{label}
  </span>
);

export function CountUp({ value, decimals = 0, suffix = "" }) {
  const [v, setV] = useState(0);
  useEffect(() => { const c = animate(0, value, { duration: 1, onUpdate: setV }); return () => c.stop(); }, [value]);
  return <>{v.toFixed(decimals)}{suffix}</>;
}

export const Stat = ({ icon: Icon, label, value, decimals, suffix, color = "#a78bfa" }) => (
  <div className="glass p-5 transition hover:-translate-y-0.5 hover:border-white/20">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: color + "22", color }}><Icon size={20} /></div>
    <div className="font-display text-3xl font-semibold"><CountUp value={value} decimals={decimals} suffix={suffix} /></div>
    <div className="mt-1 text-sm text-slate-400">{label}</div>
  </div>
);

export const Empty = ({ title, hint, action }) => (
  <div className="glass flex flex-col items-center px-6 py-14 text-center">
    <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 3 }} className="mb-4 rounded-2xl bg-violet-500/15 p-4 text-violet-300"><Inbox size={32} /></motion.div>
    <h3 className="text-lg font-semibold">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-slate-400">{hint}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const Loading = ({ text = "Loading…" }) => (
  <div className="space-y-4"><div className="flex items-center gap-2 text-slate-400"><Loader2 className="animate-spin" size={18} />{text}</div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-32" />)}</div><div className="skeleton h-64" /></div>
);

export const ErrorBox = ({ msg, retry }) => (
  <div className="glass border-rose-400/30 p-6 text-center"><p className="text-rose-300">{msg}</p>{retry && <button className="btn btn-ghost mt-4" onClick={retry}>Try again</button>}</div>
);

export function Modal({ open, onClose, title, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div className="glass max-h-[90vh] w-full max-w-2xl overflow-y-auto bg-[#0d1130] p-6" initial={{ scale: 0.94, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 20 }} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-semibold">{title}</h2>
              <button onClick={onClose} className="rounded-lg p-1 hover:bg-white/10" aria-label="Close"><X size={20} /></button></div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const FIELDS = [
  { k: "marks", label: "Internal marks (%)", max: 100, step: 1 },
  { k: "attendance", label: "Attendance (%)", max: 100, step: 1 },
  { k: "assignment", label: "Assignment score (%)", max: 100, step: 1 },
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
  const [f, setF] = useState({ name: "", roll_no: "", marks: 60, attendance: 80, assignment: 65, study_hours: 3, ...initial });
  const [err, setErr] = useState("");
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    const m = validate(f, withName);
    if (m) return setErr(m);
    setErr(""); onSubmit(f);
  };
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {withName && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Full name<input className="field mt-1" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Meera Nair" /></label>
          <label className="block text-sm">Roll number (optional)<input className="field mt-1" value={f.roll_no} onChange={(e) => set("roll_no", e.target.value)} placeholder="e.g. CS2025014" /></label>
        </div>
      )}
      {FIELDS.map((x) => (
        <div key={x.k}>
          <div className="mb-1 flex items-center justify-between text-sm"><span>{x.label}</span>
            <input type="number" min="0" max={x.max} step={x.step} className="field !w-24 !py-1 text-right" value={f[x.k]} onChange={(e) => set(x.k, e.target.value)} aria-label={x.label} /></div>
          <input type="range" min="0" max={x.max} step={x.step} value={f[x.k] === "" ? 0 : f[x.k]} onChange={(e) => set(x.k, e.target.value)} />
        </div>
      ))}
      {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300" role="alert">{err}</p>}
      <button className="btn btn-primary w-full justify-center" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />}{submitLabel}</button>
    </form>
  );
}

export function ResultPanel({ r }) {
  const pct = Math.round(r.confidence * 100), C = 2 * Math.PI * 52, color = CAT[r.prediction];
  const pc = { high: "#fb7185", medium: "#fbbf24", low: "#34d399" };
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-6">
        <svg width="130" height="130" viewBox="0 0 130 130" aria-label={`Confidence ${pct}%`}>
          <circle cx="65" cy="65" r="52" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="10" />
          <motion.circle cx="65" cy="65" r="52" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - r.confidence) }} transition={{ duration: 1 }} transform="rotate(-90 65 65)" />
          <text x="65" y="72" textAnchor="middle" fill="#fff" fontSize="26" fontWeight="700" fontFamily="Sora">{pct}%</text>
        </svg>
        <div><div className="text-sm text-slate-400">Predicted performance</div><div className="my-1 font-display text-3xl font-semibold" style={{ color }}>{r.prediction}</div>
          <div className="text-sm text-slate-400">model confidence</div>{r.support && <div className="mt-2 text-sm text-amber-300">Needs academic support ({r.support})</div>}</div>
      </div>
      <div className="space-y-2">
        {LABELS.map((l) => (
          <div key={l} className="flex items-center gap-3 text-sm"><span className="w-20 text-slate-300">{l}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full" style={{ background: CAT[l] }} initial={{ width: 0 }} animate={{ width: `${r.probabilities[l] * 100}%` }} transition={{ duration: 0.8 }} /></div>
            <span className="w-12 text-right tabular-nums text-slate-400">{(r.probabilities[l] * 100).toFixed(1)}%</span></div>
        ))}
      </div>
      <div><h3 className="mb-2 font-semibold">Personalised recommendations</h3>
        <div className="space-y-2">{r.recommendations.map((x, i) => (
          <div key={i} className="rounded-xl border border-white/10 bg-white/[.03] p-3" style={{ borderLeft: `3px solid ${pc[x.priority]}` }}>
            <div className="text-sm font-semibold">{x.title} <span className="ml-1 text-xs font-normal" style={{ color: pc[x.priority] }}>{x.priority} priority</span></div>
            <p className="mt-0.5 text-sm text-slate-400">{x.detail}</p></div>))}</div></div>
    </div>
  );
}
