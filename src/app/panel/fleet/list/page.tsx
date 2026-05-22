"use client";

import { useState, useEffect } from "react";
import { 
  Car, ShieldAlert, TrendingDown, ClipboardList, 
  Search, Plus, Filter, ArrowUpRight, AlertTriangle,
  CheckCircle2, Clock, FileText, ChevronRight, Loader2,
  Wallet, Scale, Activity, BellRing, Building2, 
  ArrowLeft, Download
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";

export default function FleetListPage() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/fleet/stats")
      .then(r => r.json())
      .then(d => {
        setVehicles(d.vehicles);
        setLoading(false);
      });
  }, []);

  const filteredVehicles = vehicles.filter(v => {
    if (filter === "critical") return v.vehicleDetail?.riskLevel === "CRITICAL";
    if (filter === "warning") return v.vehicleDetail?.riskLevel === "MEDIUM";
    return true;
  });

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-slate-400 font-black italic uppercase tracking-widest text-[10px]">Filo Listesi Yükleniyor...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-4 bg-white border border-slate-200 rounded-2xl hover:border-indigo-600 transition-all text-slate-400">
             <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter italic uppercase">
              Aktif Filo Envanteri
            </h1>
            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] ml-1 italic">Tüm Araçların Hukuki ve Finansal Dökümü</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="p-4 bg-white border border-slate-200 rounded-2xl text-slate-400 hover:text-indigo-600 transition-all shadow-sm">
             <Download className="w-5 h-5" />
          </button>
          <Link href="/panel/fleet/analysis" className="px-8 py-4 bg-indigo-600 text-white rounded-[2rem] font-black text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center gap-3 uppercase italic">
            <Plus className="w-4 h-4" /> Yeni Araç Ekle
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 p-1.5 bg-slate-100 rounded-[2rem] w-fit">
         <FilterButton active={filter === "all"} onClick={() => setFilter("all")} label="Tüm Filo" count={vehicles.length} />
         <FilterButton active={filter === "critical"} onClick={() => setFilter("critical")} label="Kritik Risk" count={vehicles.filter(v => v.vehicleDetail?.riskLevel === "CRITICAL").length} isCritical />
         <FilterButton active={filter === "warning"} onClick={() => setFilter("warning")} label="Dikkat Gerekenler" count={vehicles.filter(v => v.vehicleDetail?.riskLevel === "MEDIUM").length} />
      </div>

      {/* Table Container */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-2xl overflow-hidden">
         <table className="w-full text-left">
            <thead>
               <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic">Araç Bilgisi</th>
                  <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic">Sahiplik / Tip</th>
                  <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic">Hukuki Durum</th>
                  <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic text-right">Mali Yük</th>
                  <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic"></th>
               </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
               {filteredVehicles.map((v) => (
                 <tr key={v.id} className="group hover:bg-slate-50/50 transition-all cursor-pointer" onClick={() => router.push(`/panel/fleet/${v.id}`)}>
                    <td className="px-10 py-8">
                       <div className="flex items-center gap-4">
                          <div className={clsx(
                            "w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110 shadow-sm",
                            v.vehicleDetail?.riskLevel === "CRITICAL" ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"
                          )}>
                             <Car className="w-6 h-6" />
                          </div>
                          <div>
                             <p className="text-base font-black text-slate-900 tracking-tighter italic uppercase">{v.vehicleDetail?.plate || v.name}</p>
                             <p className="text-[9px] font-bold text-slate-400 uppercase italic mt-0.5">{v.employee ? `${v.employee.firstName} ${v.employee.lastName}` : "Zimmetsiz"}</p>
                          </div>
                       </div>
                    </td>
                    <td className="px-10 py-8">
                       <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-black text-slate-700 uppercase italic">{v.vehicleDetail?.ownershipType || "Özmal"}</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase italic">{v.vehicleDetail?.vehicleType || "Binek"}</span>
                       </div>
                    </td>
                    <td className="px-10 py-8">
                       <div className="flex items-center gap-2">
                          <div className={clsx("w-2 h-2 rounded-full", v.vehicleDetail?.riskLevel === "CRITICAL" ? "bg-rose-500 animate-pulse" : "bg-emerald-500")}></div>
                          <span className={clsx(
                            "px-3 py-1 rounded-lg text-[9px] font-black uppercase italic border",
                            v.vehicleDetail?.riskLevel === "CRITICAL" ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
                          )}>
                             {v.vehicleDetail?.riskLevel === "CRITICAL" ? "KRİTİK RİSK" : "UYUMLU"}
                          </span>
                       </div>
                    </td>
                    <td className="px-10 py-8 text-right">
                       <p className="text-sm font-black text-slate-900 italic">{(v.vehicleDetail?.delayedAmount || 0).toLocaleString()} ₺</p>
                       <p className="text-[9px] font-bold text-slate-400 uppercase italic mt-0.5">Geciken Borç</p>
                    </td>
                    <td className="px-10 py-8 text-right">
                       <div className="p-3 bg-white border border-slate-100 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-all inline-flex">
                          <ChevronRight className="w-4 h-4" />
                       </div>
                    </td>
                 </tr>
               ))}
            </tbody>
         </table>
      </div>
    </div>
  );
}

function FilterButton({ active, onClick, label, count, isCritical }: any) {
  return (
    <button onClick={onClick} className={clsx(
      "flex items-center gap-3 px-6 py-3 rounded-[1.5rem] text-[10px] font-black uppercase italic transition-all",
      active 
        ? (isCritical ? "bg-rose-600 text-white shadow-lg shadow-rose-200" : "bg-white text-indigo-600 shadow-sm") 
        : "text-slate-500 hover:text-slate-900"
    )}>
      {label}
      <span className={clsx(
        "px-2 py-0.5 rounded-md text-[8px] font-black",
        active ? (isCritical ? "bg-rose-500 text-white" : "bg-indigo-50 text-indigo-600") : "bg-slate-200 text-slate-500"
      )}>{count}</span>
    </button>
  );
}
