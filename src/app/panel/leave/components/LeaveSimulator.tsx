"use client";

import { useState, useMemo } from "react";
import { TrendingUp, Calendar, ChevronRight, Info, Calculator } from "lucide-react";
import { clsx } from "clsx";
import { format, addYears } from "date-fns";
import { tr } from "date-fns/locale";

interface Props {
  employee: {
    firstName: string;
    lastName: string;
    hireDate: string;
    currentBalance: number;
  };
  rules: {
    minYears: number;
    maxYears: number | null;
    days: number;
  }[];
  onClose: () => void;
}

export default function LeaveSimulator({ employee, rules, onClose }: Props) {
  const [targetYears, setTargetYears] = useState(5);
  const hireDate = new Date(employee.hireDate);

  const simulation = useMemo(() => {
    const results = [];
    let currentBalance = employee.currentBalance;
    const today = new Date();
    
    for (let i = 1; i <= targetYears; i++) {
      const simDate = addYears(today, i);
      const yearsOfService = Math.floor((simDate.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
      
      const rule = rules.find(r => 
        yearsOfService >= r.minYears && (r.maxYears === null || yearsOfService < r.maxYears)
      );
      
      const entitledDays = rule ? rule.days : 14;
      currentBalance += entitledDays;

      results.push({
        year: simDate.getFullYear(),
        yearsOfService,
        entitledDays,
        estimatedBalance: currentBalance,
        date: simDate
      });
    }
    return results;
  }, [employee, rules, targetYears]);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[3rem] shadow-2xl border border-slate-100 dark:border-white/5 overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-slate-50 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black uppercase italic tracking-tight text-slate-900 dark:text-white">
                Hak Ediş Simülatörü
              </h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase italic">
                {employee.firstName} {employee.lastName} • İşe Giriş: {format(hireDate, "d MMMM yyyy", { locale: tr })}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-[10px] font-black uppercase italic text-slate-400 hover:text-rose-500 transition-colors">Kapat</button>
        </div>

        <div className="p-8 space-y-8">
          <div className="flex items-center justify-between p-6 bg-indigo-50 dark:bg-indigo-500/5 rounded-3xl border border-indigo-100 dark:border-indigo-500/10">
            <div className="flex items-center gap-3">
              <Calculator className="w-5 h-5 text-indigo-600" />
              <span className="text-[11px] font-black uppercase italic text-indigo-900 dark:text-indigo-200">Simülasyon Süresi (Yıl)</span>
            </div>
            <div className="flex gap-2">
              {[3, 5, 10].map(y => (
                <button 
                  key={y}
                  onClick={() => setTargetYears(y)}
                  className={clsx(
                    "px-4 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all",
                    targetYears === y ? "bg-indigo-600 text-white shadow-lg" : "bg-white dark:bg-white/10 text-slate-400"
                  )}
                >
                  {y} Yıl
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {simulation.map((item, idx) => (
              <div key={idx} className="flex items-center gap-4 group">
                <div className="w-16 text-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase italic block">{item.year}</span>
                  <div className="w-px h-8 bg-slate-100 dark:bg-white/10 mx-auto mt-2" />
                </div>
                <div className="flex-1 p-5 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 flex items-center justify-between group-hover:border-indigo-500/30 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 flex flex-col items-center justify-center border border-slate-100 dark:border-white/5">
                      <span className="text-[10px] font-black italic">{item.yearsOfService}</span>
                      <span className="text-[7px] font-bold text-slate-400 uppercase italic">KIDEM</span>
                    </div>
                    <div>
                      <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">Yıllık Hak Ediş</p>
                      <p className="text-[9px] font-bold text-emerald-500 uppercase italic">+{item.entitledDays} GÜN</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase italic text-slate-400">Tahmini Toplam</p>
                    <p className="text-sm font-black italic text-indigo-600">{item.estimatedBalance} GÜN</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-amber-50 dark:bg-amber-500/5 rounded-2xl flex items-start gap-3 border border-amber-100 dark:border-amber-500/10">
            <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-[9px] font-bold text-amber-700 dark:text-amber-300 uppercase italic leading-relaxed">
              Bu simülasyon, personelin mevcut bakiyesi ve şirketin güncel kıdem kuralları baz alınarak yapılmıştır. Kullanılacak izinler ve kural değişiklikleri sonuçları etkileyebilir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
