"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Eye, Smartphone, Monitor, Laptop, Box } from "lucide-react";

export function PersonAssetsModal({ employee, onClose }: { employee: any, onClose: () => void }) {
  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/assets?employeeId=${employee.id}&limit=100`)
      .then(r => r.json())
      .then(d => {
        setAssets(d.data ?? []);
        setLoading(false);
      });
  }, [employee.id]);

  const getIcon = (cat: string) => {
    if (cat.includes("Laptop")) return <Laptop className="w-5 h-5" />;
    if (cat.includes("Telefon")) return <Smartphone className="w-5 h-5" />;
    if (cat.includes("Monitör")) return <Monitor className="w-5 h-5" />;
    return <Box className="w-5 h-5" />;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-xl">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[3.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] overflow-hidden animate-in zoom-in-95 duration-500 border border-white/10">
        <div className="bg-slate-900 p-10 flex justify-between items-center relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full -mr-32 -mt-32 blur-3xl animate-pulse"></div>
          <div className="flex items-center gap-6 relative z-10">
            <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 flex items-center justify-center shadow-2xl rotate-3">
              <Eye className="w-10 h-10 text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.4em] italic mb-1">PERSONEL ZİMMET DÖKÜMÜ</p>
              <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter leading-none">
                {employee.firstName} {employee.lastName}
              </h2>
              <p className="text-white/40 text-[10px] font-bold mt-2 uppercase tracking-widest italic">Toplam {assets.length} Adet Kayıtlı Varlık</p>
            </div>
          </div>
          <button onClick={onClose} className="p-4 hover:bg-white/10 rounded-[1.5rem] text-white/50 transition-all hover:text-white border border-white/5"><X className="w-8 h-8" /></button>
        </div>

        <div className="p-10 bg-slate-50/50 dark:bg-black/20 max-h-[60vh] overflow-y-auto custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
               <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
               <p className="text-[10px] font-black text-slate-400 uppercase italic">Veriler Hazırlanıyor...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {assets.map((asset) => (
                <div key={asset.id} className="bg-white dark:bg-slate-800 p-6 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm hover:shadow-xl transition-all group relative overflow-hidden">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-indigo-500 shadow-inner group-hover:scale-110 transition-transform">
                      {getIcon(asset.category)}
                    </div>
                    <div className="flex-1">
                      <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest italic mb-0.5">{asset.category}</p>
                      <h4 className="font-black text-slate-800 dark:text-white text-lg leading-tight uppercase italic">{asset.name}</h4>
                      <p className="text-[10px] font-mono text-slate-400 mt-1">{asset.serialNumber || "S/N: BELİRTİLMEMİŞ"}</p>
                    </div>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-50 dark:border-white/5 flex justify-between items-center">
                    <div className="text-[9px] font-bold text-slate-400">
                      ZİMMET TARİHİ: <span className="text-slate-600 dark:text-slate-300 italic">{asset.assignedAt ? new Date(asset.assignedAt).toLocaleDateString('tr-TR') : "-"}</span>
                    </div>
                    <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[8px] font-black rounded-lg uppercase italic border border-emerald-100 dark:border-emerald-500/20">AKTİF KULLANIM</span>
                  </div>
                </div>
              ))}
              {assets.length === 0 && (
                <div className="col-span-full py-20 text-center space-y-4">
                  <Box className="w-16 h-16 text-slate-200 mx-auto opacity-20" />
                  <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Henüz zimmetli varlık bulunmuyor</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-8 bg-slate-900 flex justify-end items-center gap-4 border-t border-white/5">
           <p className="text-[10px] font-black text-white/30 uppercase italic tracking-widest mr-auto">Hiipota Asset Management — {new Date().getFullYear()}</p>
           <button onClick={onClose} className="px-10 py-4 bg-white/5 text-white/70 hover:bg-white/10 rounded-2xl font-black text-[11px] uppercase italic transition-all">Kapat</button>
           <button onClick={() => window.print()} className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase italic hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-600/20">Yazdır / PDF Al</button>
        </div>
      </div>
    </div>
  );
}
