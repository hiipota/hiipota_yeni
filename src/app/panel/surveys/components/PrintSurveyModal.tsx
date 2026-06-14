"use client";

import { useState } from "react";
import { Printer, X } from "lucide-react";

export function PrintSurveyModal({ surveys, onClose, onPrint }: any) {
  const [selectedSurvey, setSelectedSurvey] = useState("");
  const [printSet, setPrintSet] = useState("all");
  const [withWatermark, setWithWatermark] = useState(false);

  const activeSurveys = surveys.filter((s: any) => s.status === "ACTIVE" || s.status === "DRAFT" || s.status === "CLOSE!D"); // or just all surveys

  const handlePrint = () => {
    const targetId = selectedSurvey || "all-questions";
    onPrint(targetId, printSet, withWatermark);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-800 flex items-center justify-center">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-800 tracking-tight">Anket Yazdır</h2>
              <p className="text-xs text-slate-500 font-medium">Yazdırmak istedixiniz anketi ve seti seçin</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Anket Seçin</label>
            <select
              value={selectedSurvey}
              onChange={(e) => setSelectedSurvey(e.target.value)}
              className="w-full h-12 px-4 rounded-xl border-slate-200 bg-slate-50 text-sm focus:ring-2 focus:ring-slate-1000 focus:border-slate-1000 outline-none transition-all"
            >
              <option value="">Tüm Soru Bankasını Yazdır</option>
              {activeSurveys.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.title} ({s.tenant?.name || "Bilinmiyor"})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Soru Seti</label>
            <div className="grid grid-cols-1 gap-2">
              {[
                { id: "all", label: "Tüm Set", desc: "Standart ve yedek soruların tamamı" },
                { id: "standard", label: "Standart Set", desc: "Sadece standart sorular" },
                { id: "backup", label: "Yedek Sorular", desc: "Sadece yedek sorular" }
              ].map((set) => (
                <button
                  key={set.id}
                  onClick={() => setPrintSet(set.id)}
                  className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all ${
                    printSet === set.id 
                      ? 'border-slate-800 bg-slate-100' 
                      : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span className={`text-sm font-bold ${printSet === set.id ? 'text-slate-900' : 'text-slate-700'}`}>{set.label}</span>
                  <span className={`text-xs ${printSet === set.id ? 'text-slate-800/80' : 'text-slate-500'}`}>{set.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
              <div className="relative flex items-center">
                <input 
                  type="checkbox" 
                  checked={withWatermark}
                  onChange={(e) => setWithWatermark(e.target.checked)}
                  className="peer sr-only" 
                />
                <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-800"></div>
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-700">Güvenlik Filigranı</span>
                <span className="text-xs text-slate-500">Sayfa arkaplanına yönetici adı ve tarih basılır</span>
              </div>
            </label>
          </div>

        </div>

        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-200 bg-slate-200/50 rounded-xl transition-all"
          >
            İptal
          </button>
          <button 
            onClick={handlePrint}
            
            className="px-6 py-2.5 text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl transition-all shadow-lg shadow-slate-200"
          >
            Yazdır
          </button>
        </div>
      </div>
    </div>
  );
}

