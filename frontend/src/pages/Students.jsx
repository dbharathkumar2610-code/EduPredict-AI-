import { useCallback, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Search, Pencil, Trash2, Eye, Sparkles } from "lucide-react";
import { api } from "../api";
import { useFetch } from "../hooks";
import { Badge, Modal, StudentForm, ResultPanel, Empty, Loading, ErrorBox, LABELS } from "../components/ui";

export default function Students({ toast }) {
  const fn = useCallback(api.students, []);
  const { data, loading, error, reload } = useFetch(fn);
  const [q, setQ] = useState(""); const [cat, setCat] = useState("All");
  const [modal, setModal] = useState(null); const [busy, setBusy] = useState(false);

  const rows = useMemo(() => (data || []).filter((s) => (cat === "All" || s.prediction === cat) && (s.name + s.roll_no).toLowerCase().includes(q.toLowerCase())), [data, q, cat]);
  const save = async (f) => {
    setBusy(true);
    try { modal.student ? await api.update(modal.student.id, f) : await api.add(f); toast(modal.student ? "Student updated" : "Student added"); setModal(null); reload(); }
    catch (e) { toast(e.message, true); } finally { setBusy(false); }
  };
  const del = async (s) => {
    if (!window.confirm(`Delete ${s.name}? This cannot be undone.`)) return;
    try { await api.remove(s.id); toast("Student deleted"); reload(); } catch (e) { toast(e.message, true); }
  };
  const seed = async () => { try { await api.seed(); toast("Added 16 sample students"); reload(); } catch (e) { toast(e.message, true); } };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold">Students</h1><p className="text-slate-400">Every prediction is recalculated live by the model.</p></div>
        <button className="btn btn-primary" onClick={() => setModal({ type: "form" })}><Plus size={18} />Add student</button>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3 top-3.5 text-slate-500" /><input className="field !pl-9" placeholder="Search by name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="field !w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by performance">{["All", ...LABELS].map((l) => <option key={l} className="bg-[#0d1130]">{l}</option>)}</select>
      </div>
      {loading && <Loading text="Loading students…" />}
      {error && <ErrorBox msg={error} retry={reload} />}
      {data && data.length === 0 && <Empty title="No student records" hint="Add your first student to get a prediction, or load sample data to explore." action={<button className="btn btn-ghost" onClick={seed}><Sparkles size={16} />Load sample students</button>} />}
      {data && data.length > 0 && (rows.length === 0 ? <Empty title="No matches" hint="Try a different name or clear the performance filter." /> : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-slate-400"><tr className="border-b border-white/10">{["Student", "Marks", "Attendance", "Assignments", "Study h/day", "Prediction", "Confidence", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id} className="border-b border-white/5 transition hover:bg-white/5">
                <td className="px-4 py-3"><div className="font-medium">{s.name}</div><div className="text-xs text-slate-500">{s.roll_no || "—"}</div></td>
                <td className="px-4 py-3 tabular-nums">{s.marks}</td><td className="px-4 py-3 tabular-nums">{s.attendance}%</td><td className="px-4 py-3 tabular-nums">{s.assignment}</td><td className="px-4 py-3 tabular-nums">{s.study_hours}</td>
                <td className="px-4 py-3"><Badge label={s.prediction} /></td><td className="px-4 py-3 tabular-nums">{Math.round(s.confidence * 100)}%</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button className="rounded-lg p-2 hover:bg-white/10" aria-label={`View ${s.name}`} onClick={() => setModal({ type: "view", student: s })}><Eye size={16} /></button>
                  <button className="rounded-lg p-2 hover:bg-white/10" aria-label={`Edit ${s.name}`} onClick={() => setModal({ type: "form", student: s })}><Pencil size={16} /></button>
                  <button className="rounded-lg p-2 text-rose-300 hover:bg-rose-500/10" aria-label={`Delete ${s.name}`} onClick={() => del(s)}><Trash2 size={16} /></button></td></tr>))}</tbody>
          </table>
        </motion.div>
      ))}
      <Modal open={modal?.type === "form"} onClose={() => setModal(null)} title={modal?.student ? "Edit student" : "Add student"}>
        {modal?.type === "form" && <StudentForm initial={modal.student} busy={busy} submitLabel={modal.student ? "Save changes" : "Add student"} onSubmit={save} />}
      </Modal>
      <Modal open={modal?.type === "view"} onClose={() => setModal(null)} title={modal?.student?.name || ""}>{modal?.type === "view" && <ResultPanel r={modal.student} />}</Modal>
    </div>
  );
}
