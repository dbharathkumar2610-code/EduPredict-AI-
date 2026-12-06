import { useCallback, useState } from "react";
import { LifeBuoy, PartyPopper } from "lucide-react";
import { api } from "../api";
import { useFetch } from "../hooks";
import { Badge, Modal, ResultPanel, Empty, Loading, ErrorBox } from "../components/ui";

export default function Support() {
  const fn = useCallback(api.students, []);
  const { data, loading, error, reload } = useFetch(fn);
  const [sel, setSel] = useState(null);
  const list = (data || []).filter((s) => s.support).sort((a, b) => (a.support === "Critical" ? -1 : 1) - (b.support === "Critical" ? -1 : 1) || b.confidence - a.confidence);
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl font-bold">Academic support</h1><p className="text-slate-400">Critical = predicted At Risk. Watch = predicted Average with two or more warning signs (attendance under 75%, marks under 50, assignments under 50, or under 2 study hours).</p></div>
      {loading && <Loading />}{error && <ErrorBox msg={error} retry={reload} />}
      {data && data.length === 0 && <Empty title="No students to review" hint="Add students first, then anyone who needs help will appear here." />}
      {data && data.length > 0 && list.length === 0 && <Empty title="Everyone is on track" hint="No student is currently flagged for support." />}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => (
          <button key={s.id} onClick={() => setSel(s)} className="glass p-5 text-left transition hover:-translate-y-0.5 hover:border-white/25">
            <div className="flex items-start justify-between"><div><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-500">{s.roll_no || "No roll number"}</div></div><Badge label={s.prediction} /></div>
            <div className={`mt-3 inline-flex items-center gap-1.5 text-sm ${s.support === "Critical" ? "text-rose-300" : "text-amber-300"}`}><LifeBuoy size={15} />{s.support}</div>
            <div className="mt-3 grid grid-cols-4 gap-2 text-center text-xs text-slate-400">{[["Marks", s.marks], ["Attend.", s.attendance], ["Assign.", s.assignment], ["Study h", s.study_hours]].map(([l, v]) => <div key={l} className="rounded-lg bg-white/5 py-2"><div className="text-sm font-semibold text-slate-100">{v}</div>{l}</div>)}</div>
            <p className="mt-3 text-sm text-slate-400">Top action: {s.recommendations[0].title}</p>
          </button>))}
      </div>
      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.name || ""}>{sel && <ResultPanel r={sel} />}</Modal>
    </div>
  );
}
