"use client";

import { Activity } from "lucide-react";

export default function NotificationSimulatorTrigger() {
  const triggerSimulation = async () => {
    const res = await fetch('/api/notifications/simulate');
    if (res.ok) {
      window.location.reload();
    }
  };

  return (
    <button 
      onClick={triggerSimulation}
      className="px-2 py-1 bg-slate-100 dark:bg-white/5 rounded-lg text-[7px] font-black hover:bg-indigo-600 hover:text-white transition-all opacity-20 hover:opacity-100"
    >
      SİMÜLE ET
    </button>
  );
}
