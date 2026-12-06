import { useState, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, Users, BrainCircuit, LifeBuoy, Cpu, Menu, GraduationCap, X } from "lucide-react";
import Dashboard from "./pages/Dashboard.jsx";
import Students from "./pages/Students.jsx";
import Predict from "./pages/Predict.jsx";
import Support from "./pages/Support.jsx";
import Model from "./pages/Model.jsx";

const NAV = [
  ["dashboard", "Dashboard", LayoutDashboard], ["students", "Students", Users], ["predict", "Predict", BrainCircuit],
  ["support", "Support list", LifeBuoy], ["model", "Model insights", Cpu],
];

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const toast = useCallback((msg, bad = false) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg, bad }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  const go = (p) => { setPage(p); setOpen(false); window.scrollTo(0, 0); };
  const Page = { dashboard: Dashboard, students: Students, predict: Predict, support: Support, model: Model }[page];

  return (
    <div className="min-h-screen md:pl-64">
      <button className="glass fixed left-4 top-4 z-40 p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X size={20} /> : <Menu size={20} />}</button>
      <aside className={`glass fixed inset-y-0 left-0 z-30 w-64 rounded-none border-y-0 border-l-0 bg-[#0a0e27]/90 p-5 transition-transform md:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="mb-8 mt-12 flex items-center gap-3 md:mt-0"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-500"><GraduationCap size={22} /></div>
          <div><div className="font-display font-semibold leading-tight">EduPredict AI</div><div className="text-xs text-slate-400">Performance intelligence</div></div></div>
        <nav className="space-y-1">{NAV.map(([k, label, Icon]) => (
          <button key={k} onClick={() => go(k)} className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${page === k ? "text-white" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}>
            {page === k && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-violet-500/20 ring-1 ring-violet-400/40" />}
            <Icon size={18} className="relative" /><span className="relative">{label}</span></button>))}</nav>
      </aside>
      <main className="mx-auto max-w-7xl px-4 pb-10 pt-20 md:px-8 md:pt-8">
        <AnimatePresence mode="wait"><motion.div key={page} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22 }}><Page go={go} toast={toast} /></motion.div></AnimatePresence>
      </main>
      <div className="fixed bottom-4 right-4 z-[60] space-y-2" aria-live="polite">
        <AnimatePresence>{toasts.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} className={`glass bg-[#0d1130] px-4 py-3 text-sm ${t.bad ? "border-rose-400/40 text-rose-200" : "border-emerald-400/40 text-emerald-200"}`}>{t.msg}</motion.div>))}</AnimatePresence>
      </div>
    </div>
  );
}
