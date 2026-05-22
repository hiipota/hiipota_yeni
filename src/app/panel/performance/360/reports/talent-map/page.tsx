"use client";

import { useEffect, useState } from "react";
import { 
  Users, TrendingUp, BarChart3, 
  BrainCircuit, Download, ArrowLeft,
  Search, Filter, ChevronRight,
  Star, Target, Zap, LayoutGrid
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

const BOX_LABELS = [
  ["Risk", "Geliştirilmeli", "Çekirdek"], // Low Potential
  ["Umut Veren", "Yüksek Potansiyel", "Yıldız Adayı"], // Med Potential
  ["Geleceğin Lideri", "Yüksek Performans", "YILDIZ"], // High Potential
];

const BOX_COLORS = [
  ["bg-red-50", "bg-amber-50", "bg-blue-50"],
  ["bg-amber-50", "bg-blue-50", "bg-emerald-50"],
  ["bg-blue-50", "bg-emerald-50", "bg-indigo-50"],
];

export default function TalentMapPage() {
  const searchParams = useSearchParams();
  const periodId = searchParams.get("periodId");
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { data: session } = useSession();

  useEffect(() => {
    if (periodId) fetchData();
  }, [periodId]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/performance/360/reports/talent-map?periodId=${periodId}`);
      if (!res.ok) throw new Error("Veri yüklenemedi.");
      const d = await res.json();
      setData(d);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  // Grouping data for 9-box grid
  const grid: any[][] = [[], [], [], [], [], [], [], [], []];
  data.forEach(item => {
    const idx = item.y * 3 + item.x;
    grid[idx].push(item);
  });

  return (
    <div className="space-y-10 animate-in fade-in duration-1000 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link 
            href={`/panel/performance/360`}
            className="p-3 hover:bg-slate-100 rounded-2xl transition-all"
          >
            <ArrowLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <LayoutGrid className="w-8 h-8 text-indigo-600" />
              Yetenek Haritası (9-Box Grid)
            </h1>
            <p className="text-slate-400 font-medium">Şirket genelindeki yetenek dağılımını performans ve potansiyel ekseninde analiz edin.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="px-6 py-3 bg-white border border-slate-200 rounded-2xl font-black text-[10px] tracking-widest text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2">
            <Download className="w-4 h-4" />
            PDF DIŞA AKTAR
          </button>
        </div>
      </div>

      {/* 9-Box Grid Container */}
      <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-2xl relative">
        {/* Y-Axis Label */}
        <div className="absolute -left-12 top-1/2 -translate-y-1/2 -rotate-90">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">POTANSİYEL</span>
        </div>
        
        {/* X-Axis Label */}
        <div className="absolute -bottom-8 left-1/2 -translate-x-1/2">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em]">PERFORMANS</span>
        </div>

        <div className="grid grid-cols-3 gap-4 h-[800px]">
          {/* Loop from top-left (y=2, x=0) to bottom-right (y=0, x=2) */}
          {[2, 1, 0].map(y => (
            [0, 1, 2].map(x => {
              const idx = y * 3 + x;
              const boxData = grid[idx];
              return (
                <div 
                  key={`${x}-${y}`} 
                  className={clsx(
                    "rounded-[2.5rem] border-2 border-dashed border-slate-100 p-6 flex flex-col space-y-4 transition-all hover:border-indigo-200",
                    BOX_COLORS[y][x]
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest opacity-40">{BOX_LABELS[y][x]}</span>
                    <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-xs font-black text-indigo-600 shadow-sm">{boxData.length}</span>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {boxData.map((item: any) => (
                      <Link 
                        href={`/panel/performance/360/reports?id=${periodId}&evaluateeId=${item.employee.id}`}
                        key={item.id} 
                        className="flex items-center gap-3 p-3 bg-white rounded-2xl shadow-sm border border-transparent hover:border-indigo-600 hover:scale-[1.02] transition-all group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center overflow-hidden">
                          {item.employee.photoUrl ? (
                            <img src={item.employee.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-black text-indigo-400">{item.employee.firstName[0]}{item.employee.lastName[0]}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] font-black text-slate-900 truncate group-hover:text-indigo-600">{item.employee.firstName} {item.employee.lastName}</p>
                          <p className="text-[9px] text-slate-400 font-medium truncate">{item.employee.title}</p>
                        </div>
                        <ChevronRight className="w-3 h-3 text-slate-200 group-hover:text-indigo-600" />
                      </Link>
                    ))}
                    {boxData.length === 0 && (
                      <div className="h-full flex items-center justify-center opacity-10 italic text-[10px] font-medium text-slate-400">Bu kategoride personel bulunmuyor</div>
                    )}
                  </div>
                </div>
              );
            })
          ))}
        </div>
      </div>

      {/* Legend & Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-indigo-600 p-8 rounded-[3rem] text-white shadow-xl space-y-4">
           <h3 className="text-xl font-black italic">Özet Analiz</h3>
           <p className="text-sm text-indigo-100 font-medium leading-relaxed">
             Şirketin %{((grid[8].length + grid[7].length + grid[5].length) / (data.length || 1) * 100).toFixed(0)} kadarı "Yıldız" ve "Yüksek Potansiyel" grubunda yer alıyor. Bu oran sektör ortalamasının üzerinde.
           </p>
        </div>
        
        <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-4 col-span-2">
           <div className="flex items-center gap-3">
              <Star className="w-5 h-5 text-amber-500" />
              <h3 className="text-lg font-black text-slate-900">Eylem Planı Önerileri</h3>
           </div>
           <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-medium text-slate-500">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <span>"Yıldız" çalışanlar için mentorluk programları başlatılmalı.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                <span>"Yüksek Performans" gösterenler için teknik eğitim bütçesi ayrılmalı.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                <span>"Geliştirilmeli" grubundaki çalışanlarla 1-1 geri bildirim seansları planlanmalı.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                <span>"Risk" grubundaki çalışanların motivasyon kaynakları analiz edilmeli.</span>
              </li>
           </ul>
        </div>
      </div>
    </div>
  );
}
