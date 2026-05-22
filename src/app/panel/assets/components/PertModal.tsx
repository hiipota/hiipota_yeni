"use client";

import { useState } from "react";
import { X, Loader2, AlertCircle } from "lucide-react";

export function PertModal({ asset, onClose, onSuccess }: { asset: any, onClose: () => void, onSuccess: () => void }) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  const suggestions = [
    "Ekran kırılması, onarım maliyeti cihaz bedelini aşıyor.",
    "Sıvı teması sonucu anakart arızası.",
    "Cihaz kullanım ömrünü tamamladı, yavaşlama ve donma sorunları.",
    "Batarya şişmesi sonucu kasa deformasyonu.",
    "Donanım yükseltmesi yapılamıyor, güncel yazılımları çalıştırmıyor."
  ];

  const handlePert = async () => {
    if (!reason) return;
    setLoading(true);
    await fetch(`/api/assets/${asset.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...asset, status: "PERT", pertReason: reason })
    });
    setLoading(false);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-red-600 p-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
          <div className="flex items-center gap-3 relative z-10">
            <AlertCircle className="w-8 h-8" />
            <h2 className="font-black text-xl">Pert Bildirimi</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-10 space-y-6">
          <div className="bg-red-50 p-6 rounded-[2rem] border-2 border-red-100">
            <p className="text-[10px] font-black text-red-400 uppercase tracking-widest mb-1">PERT EDİLECEK CİHAZ</p>
            <p className="font-black text-slate-800 text-lg">{asset.name}</p>
            <p className="text-xs text-slate-500 font-mono mt-1">{asset.serialNumber || "S/N Yok"}</p>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Pert Nedeni</label>
            <textarea 
              required
              placeholder="Neden hurdaya ayrılıyor? Detaylı yazınız..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full border-2 border-slate-100 rounded-3xl px-5 py-4 text-sm focus:border-red-500 outline-none transition-all bg-slate-50 min-h-[120px] font-medium"
            />
            <div className="flex flex-wrap gap-2 mt-2">
              {suggestions.map(s => (
                <button key={s} onClick={() => setReason(s)} className="text-[9px] font-bold px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full hover:bg-red-50 hover:text-red-600 transition-all">
                  + {s.split(',')[0]}
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={handlePert} 
            disabled={loading || !reason} 
            className="w-full py-5 bg-red-600 text-white rounded-[2rem] font-black text-sm hover:bg-red-700 transition-all shadow-xl shadow-red-200 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <AlertCircle className="w-5 h-5" />}
            Cihazı Pert Et
          </button>
        </div>
      </div>
    </div>
  );
}
