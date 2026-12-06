import { useCallback } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { api } from "../api";
import { useFetch } from "../hooks";
import { Loading, ErrorBox, Stat, CAT } from "../components/ui";
import { Target, Layers, Database, ShieldCheck } from "lucide-react";

const names = { marks: "Internal marks", attendance: "Attendance", assignment: "Assignments", study_hours: "Study hours" };
export default function Model() {
  const fn = useCallback(api.model, []);
  const { data: m, loading, error, reload } = useFetch(fn);
  if (loading) return <Loading />; if (error) return <ErrorBox msg={error} retry={reload} />;
  const imp = Object.entries(m.feature_importance).map(([k, v]) => ({ name: names[k], value: +(v * 100).toFixed(1) })).sort((a, b) => b.value - a.value);
  const steps = [
    ["Generate data", `${m.samples} synthetic students. A hidden ability drives marks, attendance, assignments and study time, then random noise is added so classes overlap like real life.`],
    ["Label outcomes", "A weighted blend (50% marks, 20% attendance, 20% assignments, 10% study hours) plus noise is cut into At Risk, Average, Good and Excellent."],
    ["Split", `${m.train_size} rows to train, ${m.test_size} held back for testing (stratified so every class is represented).`],
    ["Train", `${m.algorithm}, balanced class weights. Each tree votes; the share of votes becomes the confidence score.`],
    ["Validate", `Test accuracy ${(m.accuracy * 100).toFixed(1)}%, 5-fold cross-validation ${(m.cv_mean * 100).toFixed(1)}% ± ${(m.cv_std * 100).toFixed(1)}%.`],
  ];
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl font-bold">Model insights</h1><p className="text-slate-400">How the predictor was built and how well it performs on unseen students.</p></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Target} label="Test accuracy" value={m.accuracy * 100} decimals={1} suffix="%" /><Stat icon={ShieldCheck} label="Cross-val accuracy" value={m.cv_mean * 100} decimals={1} suffix="%" color="#34d399" />
        <Stat icon={Layers} label="Macro F1 score" value={m.f1_macro * 100} decimals={1} suffix="%" color="#38bdf8" /><Stat icon={Database} label="Training samples" value={m.samples} color="#fbbf24" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass p-5"><h3 className="mb-3 font-semibold">What drives predictions</h3>
          <ResponsiveContainer width="100%" height={230}><BarChart data={imp} layout="vertical" margin={{ left: 30 }}><CartesianGrid stroke="rgba(255,255,255,.07)" horizontal={false} /><XAxis type="number" stroke="#94a3b8" unit="%" /><YAxis type="category" dataKey="name" stroke="#94a3b8" width={110} />
            <Tooltip contentStyle={{ background: "#0d1130", border: "1px solid rgba(255,255,255,.15)", borderRadius: 12 }} formatter={(v) => v + "%"} /><Bar dataKey="value" fill="#8b5cf6" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer></div>
        <div className="glass p-5"><h3 className="mb-3 font-semibold">Confusion matrix (test set)</h3>
          <div className="overflow-x-auto"><table className="w-full text-center text-sm"><thead><tr><th className="p-2 text-left text-xs text-slate-500">actual ↓ / predicted →</th>{m.labels.map((l) => <th key={l} className="p-2 text-xs" style={{ color: CAT[l] }}>{l}</th>)}</tr></thead>
            <tbody>{m.confusion_matrix.map((row, i) => { const mx = Math.max(...row); return (<tr key={i}><td className="p-2 text-left text-xs" style={{ color: CAT[m.labels[i]] }}>{m.labels[i]}</td>{row.map((v, j) => <td key={j} className="p-2 tabular-nums" style={{ background: `rgba(139,92,246,${(v / mx) * (i === j ? 0.6 : 0.3)})`, borderRadius: 8 }}>{v}</td>)}</tr>); })}</tbody></table></div>
          <p className="mt-3 text-xs text-slate-500">Most mistakes land in the neighbouring class, which is expected for boundary cases.</p></div>
      </div>
      <div className="glass p-5"><h3 className="mb-4 font-semibold">Training process</h3>
        <ol className="space-y-3">{steps.map(([t, d], i) => <li key={t} className="flex gap-4"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-300">{i + 1}</span><div><div className="font-medium">{t}</div><p className="text-sm text-slate-400">{d}</p></div></li>)}</ol></div>
    </div>
  );
}
