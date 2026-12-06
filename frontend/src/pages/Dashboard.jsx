import { Suspense, lazy, useCallback } from "react";
import { motion } from "framer-motion";
import { Users, AlertTriangle, TrendingUp, CalendarCheck, Sparkles, BrainCircuit } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, ScatterChart, Scatter, Legend } from "recharts";
import { api } from "../api";
import { useFetch } from "../hooks";
import { Stat, Badge, CAT, LABELS, Loading, ErrorBox, Empty } from "../components/ui";
const Hero3D = lazy(() => import("../components/Hero3D"));

const tip = { contentStyle: { background: "#0d1130", border: "1px solid rgba(255,255,255,.15)", borderRadius: 12 } };

export default function Dashboard({ go, toast }) {
  const fn = useCallback(api.stats, []);
  const { data, loading, error, reload } = useFetch(fn);
  const seed = async () => { try { await api.seed(); toast("Added 16 sample students"); reload(); } catch (e) { toast(e.message, true); } };

  return (
    <div className="space-y-6">
      <section className="glass relative overflow-hidden">
        <div className="grid items-center md:grid-cols-2">
          <div className="p-8 md:p-12">
            <h1 className="text-4xl font-bold leading-tight md:text-5xl">Spot struggling students <span className="text-violet-300">before</span> the exam does.</h1>
            <p className="mt-4 max-w-md text-slate-400">EduPredict reads marks, attendance, assignments and study habits, then predicts each student's performance with a trained Random Forest model.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button className="btn btn-primary" onClick={() => go("predict")}><BrainCircuit size={18} />Predict a student</button>
              <button className="btn btn-ghost" onClick={() => go("students")}>Open student records</button>
            </div>
          </div>
          <div className="h-72 md:h-96"><Suspense fallback={<div className="skeleton m-8 h-56" />}><Hero3D /></Suspense></div>
        </div>
      </section>

      {loading && <Loading text="Loading analytics…" />}
      {error && <ErrorBox msg={error} retry={reload} />}
      {data && data.total === 0 && <Empty title="No students yet" hint="Add a student, or load 16 sample records to see the dashboard come alive. Predictions come from the live model either way." action={<button className="btn btn-primary" onClick={seed}><Sparkles size={16} />Load sample students</button>} />}
      {data && data.total > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat icon={Users} label="Students tracked" value={data.total} />
            <Stat icon={AlertTriangle} label="Need academic support" value={data.needs_support} color="#fb7185" />
            <Stat icon={TrendingUp} label="Average marks" value={data.averages.marks} decimals={1} suffix="%" color="#38bdf8" />
            <Stat icon={CalendarCheck} label="Average attendance" value={data.averages.attendance} decimals={1} suffix="%" color="#34d399" />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="glass p-5"><h3 className="mb-2 font-semibold">Performance mix</h3>
              <ResponsiveContainer width="100%" height={250}><PieChart>
                <Pie data={LABELS.map((l) => ({ name: l, value: data.distribution[l] }))} dataKey="value" innerRadius={55} outerRadius={90} paddingAngle={3} stroke="none">{LABELS.map((l) => <Cell key={l} fill={CAT[l]} />)}</Pie>
                <Tooltip {...tip} /><Legend /></PieChart></ResponsiveContainer></div>
            <div className="glass p-5 lg:col-span-2"><h3 className="mb-2 font-semibold">Average scores by predicted group</h3>
              <ResponsiveContainer width="100%" height={250}><BarChart data={data.by_category}>
                <CartesianGrid stroke="rgba(255,255,255,.07)" vertical={false} /><XAxis dataKey="category" stroke="#94a3b8" /><YAxis stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip {...tip} cursor={{ fill: "rgba(255,255,255,.04)" }} /><Legend />
                <Bar dataKey="marks" name="Marks" fill="#8b5cf6" radius={[6, 6, 0, 0]} /><Bar dataKey="attendance" name="Attendance" fill="#38bdf8" radius={[6, 6, 0, 0]} /><Bar dataKey="assignment" name="Assignments" fill="#34d399" radius={[6, 6, 0, 0]} />
              </BarChart></ResponsiveContainer></div>
          </div>
          <div className="grid gap-4 lg:grid-cols-5">
            <div className="glass p-5 lg:col-span-3"><h3 className="mb-2 font-semibold">Marks vs daily study hours</h3>
              <ResponsiveContainer width="100%" height={260}><ScatterChart>
                <CartesianGrid stroke="rgba(255,255,255,.07)" /><XAxis type="number" dataKey="study_hours" name="Study hours" stroke="#94a3b8" /><YAxis type="number" dataKey="marks" name="Marks" stroke="#94a3b8" domain={[0, 100]} />
                <Tooltip {...tip} cursor={{ strokeDasharray: "3 3" }} /><Legend />
                {LABELS.map((l) => <Scatter key={l} name={l} data={data.scatter.filter((s) => s.category === l)} fill={CAT[l]} />)}
              </ScatterChart></ResponsiveContainer></div>
            <div className="glass p-5 lg:col-span-2"><h3 className="mb-3 font-semibold">Recently added</h3>
              <ul className="space-y-3">{data.recent.map((s) => (<li key={s.id} className="flex items-center justify-between"><div><div className="text-sm font-medium">{s.name}</div><div className="text-xs text-slate-500">{Math.round(s.confidence * 100)}% confidence</div></div><Badge label={s.prediction} /></li>))}</ul></div>
          </div>
        </>
      )}
    </div>
  );
}
