import { useState } from "react";
import { BrainCircuit, Save, Loader2 } from "lucide-react";
import { api } from "../api";
import { StudentForm, ResultPanel } from "../components/ui";

export default function Predict({ toast }) {
  const [res, setRes] = useState(null); const [input, setInput] = useState(null); const [busy, setBusy] = useState(false);
  const [name, setName] = useState(""); const [saving, setSaving] = useState(false);
  const run = async (f) => {
    setBusy(true);
    try { setRes(await api.predict(f)); setInput(f); } catch (e) { toast(e.message, true); } finally { setBusy(false); }
  };
  const save = async () => {
    if (!name.trim()) return toast("Enter a name to save this student.", true);
    setSaving(true);
    try { await api.add({ ...input, name }); toast("Saved to student records"); setName(""); } catch (e) { toast(e.message, true); } finally { setSaving(false); }
  };
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl font-bold">Predict performance</h1><p className="text-slate-400">Adjust the four indicators and run the model.</p></div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="glass p-6"><StudentForm withName={false} onSubmit={run} busy={busy} submitLabel="Run prediction" /></div>
        <div className="glass p-6">
          {!res && !busy && <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center text-slate-400"><BrainCircuit size={40} className="mb-3 text-violet-300" /><p className="font-medium text-slate-200">No prediction yet</p><p className="text-sm">Set the values on the left and choose Run prediction.</p></div>}
          {busy && <div className="flex min-h-[300px] items-center justify-center gap-2 text-slate-400"><Loader2 className="animate-spin" />Running model…</div>}
          {res && !busy && (<><ResultPanel r={res} />
            <div className="mt-6 flex gap-2 border-t border-white/10 pt-4"><input className="field" placeholder="Student name to save" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn btn-ghost whitespace-nowrap" onClick={save} disabled={saving}><Save size={16} />Save student</button></div></>)}
        </div>
      </div>
    </div>
  );
}
