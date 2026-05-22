"use client";

import { clsx } from "clsx";

export const getStatusBadge = (status: string) => {
  switch (status) {
    case "OPEN": return <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[9px] font-black border border-blue-500/20 uppercase">AÇIK</span>;
    case "IN_PROGRESS": return <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[9px] font-black border border-amber-500/20 uppercase">İŞLEMDE</span>;
    case "RESOLVED": return <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[9px] font-black border border-emerald-500/20 uppercase">ÇÖZÜLDÜ</span>;
    case "CLOSED": return <span className="px-2 py-0.5 rounded bg-slate-500/10 text-slate-400 text-[9px] font-black border border-slate-500/20 uppercase">KAPALI</span>;
    case "CANCELLED": return <span className="px-2 py-0.5 rounded bg-red-500/10 text-red-400 text-[9px] font-black border border-red-500/20 uppercase">İPTAL</span>;
    default: return null;
  }
};

export const getPriorityBadge = (priority: string) => {
  const colors: any = {
    CRITICAL: "bg-red-500/10 text-red-500",
    HIGH: "bg-orange-500/10 text-orange-500",
    MEDIUM: "bg-blue-500/10 text-blue-500",
    LOW: "bg-slate-500/10 text-slate-500"
  };
  return <span className={clsx("px-2 py-0.5 rounded text-[8px] font-black uppercase border border-current opacity-80", colors[priority])}>{priority}</span>;
};
