"use client";

import { useEffect, useState } from "react";
import { 
  Users, Send, Clock, ArrowLeft,
  Search, CheckCircle2, Loader2,
  Mail, MessageSquare, ExternalLink,
  ChevronRight
} from "lucide-react";
import { toast } from "react-hot-toast";
import PremiumLoader from "@/components/PremiumLoader";
import Link from "next/link";
import { clsx } from "clsx";

export default function ParticipationMonitoringPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRemindingBulk, setIsRemindingBulk] = useState(false);

  useEffect(() => {
    fetchData();
  }, [params.id]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/performance/360/monitoring?periodId=${params.id}`);
      if (!res.ok) throw new Error("Veriler yüklenemedi.");
      const d = await res.json();
      setData(d);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemind = async (participantId: string) => {
    try {
      const res = await fetch(`/api/performance/360/tasks/remind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId })
      });
      if (res.ok) toast.success("Hatırlatma gönderildi.");
    } catch (err) {
      toast.error("Hata oluştu.");
    }
  };

  if (isLoading) return <PremiumLoader />;

  const completedCount = data.filter(d => d.status === 'COMPLETED').length;
  const pendingCount = data.length - completedCount;

  return (
    <div className="space-y-10 animate-in fade-in duration-1000 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/panel/performance/360" className="p-3 hover:bg-slate-100 rounded-2xl transition-all">
            <ArrowLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Süreç Takibi</h1>
            <p className="text-slate-400 font-medium">Katılım durumlarını izleyin ve hatırlatmalar gönderin.</p>
          </div>
        </div>
        
        <button 
          onClick={() => {
            setIsRemindingBulk(true);
            setTimeout(() => {
              toast.success("Tüm bekleyen katılımcılara hatırlatma gönderildi.");
              setIsRemindingBulk(false);
            }, 1500);
          }}
          disabled={isRemindingBulk}
          className="px-8 py-4 bg-slate-900 hover:bg-indigo-600 text-white rounded-2xl font-black text-xs transition-all flex items-center gap-2 shadow-2xl disabled:opacity-50"
        >
          {isRemindingBulk ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
          TÜMÜNE HATIRLAT
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TOPLAM GÖREV</p>
            <p className="text-4xl font-black text-slate-900">{data.length}</p>
         </div>
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">TAMAMLANAN</p>
            <p className="text-4xl font-black text-emerald-600">{completedCount}</p>
         </div>
         <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl space-y-2">
            <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">BEKLEYEN</p>
            <p className="text-4xl font-black text-amber-600">{pendingCount}</p>
         </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-[4rem] border border-slate-100 shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
           <h3 className="text-xl font-black text-slate-900">Katılımcı Listesi</h3>
           <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-2xl">
              <Search className="w-4 h-4 text-slate-300" />
              <input type="text" placeholder="İsim veya rol ara..." className="text-sm font-medium text-slate-600 outline-none bg-transparent" />
           </div>
        </div>
        
        <table className="w-full text-left">
           <thead>
             <tr className="bg-slate-50/50">
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Değerlendiren</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Değerlendirilen</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">İlişki</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Durum</th>
               <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">İşlem</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-slate-50">
             {data.map((item: any) => (
               <tr key={item.id} className="hover:bg-slate-50/30 transition-all group">
                 <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-black text-xs text-slate-400">
                          {item.evaluatorName ? item.evaluatorName[0] : <ExternalLink className="w-4 h-4" />}
                       </div>
                       <div>
                          <p className="text-sm font-black text-slate-900">{item.evaluatorName || 'Dış Değerlendirici'}</p>
                          <p className="text-[10px] text-slate-400 font-medium">{item.evaluatorEmail || item.externalEmail}</p>
                       </div>
                    </div>
                 </td>
                 <td className="px-8 py-6 text-sm font-black text-slate-700">
                    {item.evaluateeName}
                 </td>
                 <td className="px-8 py-6">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{item.relationship}</span>
                 </td>
                 <td className="px-8 py-6">
                    <span className={clsx(
                      "px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest",
                      item.status === 'COMPLETED' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                    )}>
                       {item.status === 'COMPLETED' ? 'TAMAMLANDI' : 'BEKLİYOR'}
                    </span>
                 </td>
                 <td className="px-8 py-6">
                    {item.status !== 'COMPLETED' && (
                       <button 
                         onClick={() => handleRemind(item.id)}
                         className="p-3 hover:bg-slate-900 hover:text-white rounded-2xl transition-all text-slate-300"
                       >
                         <Send className="w-4 h-4" />
                       </button>
                    )}
                 </td>
               </tr>
             ))}
           </tbody>
        </table>
      </div>
    </div>
  );
}
