"use client";

import { clsx } from "clsx";

export function ReportToggle({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className={clsx(
      "px-6 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all",
      active ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
    )}>{label}</button>
  );
}

export function MiniReportItem({ plate, detail }: { plate: string; detail: string }) {
  return (
    <div className="flex items-center justify-between p-4 bg-white/60 rounded-2xl border border-white">
       <span className="text-[11px] font-black text-slate-700 italic">{plate}</span>
       <span className="text-[9px] font-bold text-slate-400 uppercase italic">{detail}</span>
    </div>
  );
}
