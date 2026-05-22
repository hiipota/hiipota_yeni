"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Clock } from "lucide-react";
import { clsx } from "clsx";

export function HistoryModal({ asset, onClose }: { asset: any, onClose: () => void }) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/assets/${asset.id}/history`)
      .then(r => r.json())
      .then(d => {
        setHistory(d.history ?? []);
        setLoading(false);
      });
  }, [asset.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Clock className="w-8 h-8 text-indigo-400" />
            <div>
              <h2 className="font-black text-xl">Zimmet Geçmişi</h2>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">{asset.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-10 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>
          ) : (
            <div className="space-y-6">
              {history.map((h, i) => (
                <div key={h.id} className="relative pl-8 before:absolute before:left-3 before:top-0 before:bottom-0 before:w-0.5 before:bg-slate-100 last:before:hidden">
                  <div className={clsx(
                    "absolute left-0 top-0 w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center",
                    h.returnedAt ? "bg-slate-200" : "bg-green-500"
                  )}></div>
                  <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-black text-slate-800">{h.employee.firstName} {h.employee.lastName}</p>
                      <span className={clsx(
                        "text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-widest",
                        h.returnedAt ? "bg-slate-200 text-slate-500" : "bg-green-100 text-green-600"
                      )}>
                        {h.returnedAt ? "İADE EDİLDİ" : "AKTİF ZİMMET"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px] mb-1">ALIŞ TARİHİ</p>
                        <p className="font-medium text-slate-600">{new Date(h.assignedAt).toLocaleString('tr-TR')}</p>
                      </div>
                      {h.returnedAt && (
                        <div>
                          <p className="text-slate-400 font-bold uppercase text-[9px] mb-1">VERİŞ TARİHİ</p>
                          <p className="font-medium text-slate-600">{new Date(h.returnedAt).toLocaleString('tr-TR')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-slate-400 font-bold">Bu cihaz için henüz bir atama geçmişi bulunmuyor.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
