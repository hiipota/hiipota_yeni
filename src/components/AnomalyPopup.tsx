"use client";
import { useState, useEffect } from "react";
import { AlertTriangle, X, ShieldAlert, Activity, ArrowRight } from "lucide-react";
import { clsx } from "clsx";

export default function AnomalyPopup({ initialAnomalies }: { initialAnomalies: any[] }) {
  const [anomalies, setAnomalies] = useState(initialAnomalies);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(initialAnomalies.length > 0);

  if (!isVisible || anomalies.length === 0) return null;

  const current = anomalies[currentIdx];

  const markAsRead = async () => {
    try {
      await fetch("/api/admin/anomalies/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: current.id })
      });
      
      const nextIdx = currentIdx + 1;
      if (nextIdx < anomalies.length) {
        setCurrentIdx(nextIdx);
      } else {
        setIsVisible(false);
      }
    } catch (e) {
      setIsVisible(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-500">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] border-4 border-rose-500/20 shadow-[0_0_50px_-12px_rgba(244,63,94,0.5)] overflow-hidden relative animate-in zoom-in-95 duration-300">
        
        {/* Pulse Background */}
        <div className="absolute inset-0 bg-gradient-to-b from-rose-500/5 to-transparent pointer-events-none" />
        
        <div className="p-8 relative">
          <div className="flex justify-between items-start mb-6">
            <div className="w-16 h-16 bg-rose-500 rounded-2xl flex items-center justify-center shadow-lg shadow-rose-500/40 animate-pulse">
              <ShieldAlert className="w-8 h-8 text-white" />
            </div>
            <button onClick={() => setIsVisible(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-colors">
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase italic leading-tight">
                GÜVENLİK ANOMALİSİ TESPİT EDİLDİ!
              </h2>
              <p className="text-rose-500 font-bold text-xs uppercase tracking-widest mt-1">
                ACİL MÜDAHALE GEREKEBİLİR
              </p>
            </div>

            <div className="bg-rose-50 dark:bg-rose-500/10 p-5 rounded-2xl border border-rose-100 dark:border-rose-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Activity className="w-3.5 h-3.5 text-rose-500" />
                <span className="text-[10px] font-black uppercase text-rose-600 italic">{current.type}</span>
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-rose-200 leading-relaxed">
                {current.content}
              </p>
            </div>

            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 italic">
                <span>{new Date(current.createdAt).toLocaleString("tr-TR")}</span>
                <span>{currentIdx + 1} / {anomalies.length}</span>
            </div>

            <button 
              onClick={markAsRead}
              className="w-full py-4 bg-slate-900 dark:bg-rose-600 hover:bg-slate-800 dark:hover:bg-rose-500 text-white rounded-2xl font-black text-sm uppercase italic transition-all flex items-center justify-center gap-3 group"
            >
              <span>ANLADIM, KAYDI KAPAT</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
