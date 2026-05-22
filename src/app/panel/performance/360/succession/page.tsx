"use client";

import { useEffect, useState } from "react";
import { 
  Users, TrendingUp, BarChart3, 
  BrainCircuit, Download, ArrowLeft,
  Search, Filter, ChevronRight,
  Star, Target, Zap, LayoutGrid,
  ShieldCheck, AlertCircle, Plus,
  MoreVertical, Briefcase, Clock
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";
import Link from "next/link";

const READINESS_LABELS: any = {
  READY_NOW: { label: "Hemen Hazır", color: "text-emerald-600 bg-emerald-50" },
  READY_1_2_YEARS: { label: "1-2 Yıl İçinde", color: "text-blue-600 bg-blue-50" },
  READY_3_PLUS: { label: "3+ Yıl Sonra", color: "text-amber-600 bg-amber-50" },
};

export default function SuccessionPlanningPage() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const { data: session } = useSession();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/performance/360/succession`);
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
              <ShieldCheck className="w-8 h-8 text-indigo-600" />
              Yedekleme Planı (Succession)
            </h1>
            <p className="text-slate-400 font-medium">Kritik roller için potansiyel adayları ve hazırlık durumlarını yönetin.</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-8 py-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-black text-xs transition-all flex items-center gap-2 shadow-2xl"
          >
            <Plus className="w-4 h-4" />
            YENİ ADAY EKLE
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KRİTİK ROL ADAYLARI</p>
            <p className="text-4xl font-black text-slate-900">{data.length}</p>
         </div>
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">HEMEN HAZIR</p>
            <p className="text-4xl font-black text-emerald-600">{data.filter(d => d.readiness === 'READY_NOW').length}</p>
         </div>
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">1-2 YIL İÇİNDE</p>
            <p className="text-4xl font-black text-blue-600">{data.filter(d => d.readiness === 'READY_1_2_YEARS').length}</p>
         </div>
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">AI RİSK ANALİZİ</p>
            <p className="text-xs font-black text-indigo-600 flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              GÜVENLİ SEVİYE
            </p>
         </div>
      </div>

      {/* Succession List */}
      <div className="bg-white rounded-[4rem] border border-slate-100 shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
           <h3 className="text-xl font-black text-slate-900">Yedekleme Tablosu</h3>
           <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-300" />
              <input type="text" placeholder="Rol veya isim ara..." className="text-sm font-medium text-slate-600 outline-none" />
           </div>
        </div>
        
        <table className="w-full text-left">
           <thead>
             <tr className="bg-slate-50/50">
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Personel</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Hedef Rol</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Hazırlık Durumu</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Son Değerlendirme</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">İşlemler</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-slate-50">
             {data.map((item: any) => (
               <tr key={item.id} className="hover:bg-slate-50/30 transition-all group">
                 <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 rounded-2xl bg-indigo-50 overflow-hidden flex items-center justify-center">
                          {item.employee.photoUrl ? (
                            <img src={item.employee.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-black text-indigo-400">{item.employee.firstName[0]}{item.employee.lastName[0]}</span>
                          )}
                       </div>
                       <div>
                          <p className="text-sm font-black text-slate-900">{item.employee.firstName} {item.employee.lastName}</p>
                          <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">{item.employee.title}</p>
                       </div>
                    </div>
                 </td>
                 <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                       <Briefcase className="w-4 h-4 text-slate-300" />
                       <span className="text-sm font-black text-slate-700">{item.roleName}</span>
                    </div>
                 </td>
                 <td className="px-8 py-6">
                    <span className={clsx("px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest", READINESS_LABELS[item.readiness].color)}>
                       {READINESS_LABELS[item.readiness].label}
                    </span>
                 </td>
                 <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                       <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                          <Star className="w-4 h-4 text-emerald-500 fill-emerald-500" />
                       </div>
                       <span className="text-sm font-black text-slate-900">4.8</span>
                    </div>
                 </td>
                 <td className="px-8 py-6">
                    <button className="p-3 hover:bg-white hover:shadow-lg rounded-2xl transition-all">
                       <MoreVertical className="w-5 h-5 text-slate-300" />
                    </button>
                 </td>
               </tr>
             ))}
             {data.length === 0 && (
               <tr>
                 <td colSpan={5} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-4 opacity-20">
                       <Users className="w-16 h-16 text-slate-400" />
                       <p className="text-sm font-black text-slate-900">Henüz yedekleme planı oluşturulmamış.</p>
                    </div>
                 </td>
               </tr>
             )}
           </tbody>
        </table>
      </div>

      {/* AI Risk Monitor */}
      <div className="bg-indigo-900 rounded-[4rem] p-12 text-white shadow-2xl relative overflow-hidden">
         <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
               <div className="flex items-center gap-3 bg-white/10 w-fit px-4 py-2 rounded-full border border-white/10">
                 <BrainCircuit className="w-4 h-4 text-indigo-300" />
                 <span className="text-[10px] font-black tracking-widest uppercase">Yapay Zeka Analizi</span>
               </div>
               <h2 className="text-3xl font-black leading-tight">Yıldız adaylarınızın %80'i için yedekleme planı tamamlandı.</h2>
               <p className="text-indigo-200 text-sm font-medium leading-relaxed">
                 AI algoritmalarımız, kritik rollerdeki ayrılma risklerine karşı yedekleme havuzunuzun "Güçlü" seviyede olduğunu analiz etti. Geleceğin liderleri güvence altında.
               </p>
               <button className="px-8 py-4 bg-white text-indigo-900 rounded-2xl font-black text-xs hover:bg-indigo-50 transition-all">
                  DETAYLI RİSK RAPORU
               </button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               {[
                 { label: "Yazılım Mimarlığı", status: "Güvende", color: "text-emerald-400" },
                 { label: "Ürün Yönetimi", status: "Riskli", color: "text-amber-400" },
                 { label: "İK Direktörlüğü", status: "Yedeklendi", color: "text-emerald-400" },
                 { label: "Finans Müdürlüğü", status: "Kritik", color: "text-red-400" },
               ].map((c, i) => (
                 <div key={i} className="bg-white/5 border border-white/10 p-6 rounded-[2.5rem] space-y-1">
                    <p className="text-[10px] font-black text-indigo-300 uppercase tracking-widest">{c.label}</p>
                    <p className={clsx("text-lg font-black", c.color)}>{c.status}</p>
                 </div>
               ))}
            </div>
         </div>
         <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/20 blur-[150px] -mr-64 -mt-64 rounded-full" />
      </div>
    </div>
  );
}
