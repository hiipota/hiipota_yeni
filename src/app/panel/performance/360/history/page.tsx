"use client";

import { useEffect, useState } from "react";
import { 
  History, ShieldCheck, Search, 
  Download, FileText, Trash2, 
  Clock, User, Settings, AlertTriangle
} from "lucide-react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

export default function PerformanceHistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("HISTORY"); // HISTORY, AUDIT_LOGS

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // Mock data for demo
      setHistory([
        { id: "1", name: "2023 Yıllık Değerlendirme", date: "2023-12-15", participants: 42, avgScore: 4.1 },
        { id: "2", name: "2023 Q3 Yetkinlik Analizi", date: "2023-09-30", participants: 38, avgScore: 3.9 },
      ]);

      setLogs([
        { id: "1", user: "Admin", action: "Süreç Başlatıldı", target: "2024 Yıllık", date: new Date(), ip: "192.168.1.1" },
        { id: "2", user: "Ahmet Y.", action: "Değerlendirme Tamamlandı", target: "Mehmet K.", date: new Date(), ip: "192.168.1.45" },
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-slate-900 rounded-3xl flex items-center justify-center shadow-2xl">
              <History className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">Geçmiş & Denetim</h1>
              <p className="text-slate-400 font-medium">Geçmiş değerlendirme dönemlerini ve sistem loglarını inceleyin.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Tabs */}
        <div className="lg:w-64 space-y-2">
           <TabButton 
             active={activeTab === "HISTORY"} 
             onClick={() => setActiveTab("HISTORY")} 
             icon={FileText} 
             label="Dönem Geçmişi" 
           />
           <TabButton 
             active={activeTab === "AUDIT_LOGS"} 
             onClick={() => setActiveTab("AUDIT_LOGS")} 
             icon={ShieldCheck} 
             label="Denetim Kayıtları" 
           />
        </div>

        {/* Content */}
        <div className="flex-1">
          {activeTab === "HISTORY" && (
            <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between mb-4">
                 <h3 className="text-2xl font-black text-slate-900">Geçmiş Dönemler</h3>
                 <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />
                    <input type="text" placeholder="Dönem ara..." className="pl-10 pr-4 py-2 bg-slate-50 rounded-xl text-xs font-bold outline-none border border-transparent focus:border-indigo-600 transition-all" />
                 </div>
              </div>

              <div className="grid gap-4">
                 {history.map((h) => (
                   <div key={h.id} className="p-6 bg-slate-50 hover:bg-white border border-transparent hover:border-slate-100 rounded-3xl flex items-center justify-between group transition-all">
                      <div className="flex items-center gap-6">
                         <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                            <Clock className="w-6 h-6" />
                         </div>
                         <div>
                            <h4 className="font-black text-slate-800">{h.name}</h4>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{h.participants} Katılımcı • Skor: {h.avgScore}</p>
                         </div>
                      </div>
                      <div className="flex gap-2">
                         <button className="p-3 bg-white text-slate-400 hover:text-indigo-600 rounded-xl shadow-sm transition-all"><Download className="w-4 h-4" /></button>
                         <button className="p-3 bg-white text-slate-400 hover:text-red-600 rounded-xl shadow-sm transition-all"><Trash2 className="w-4 h-4" /></button>
                      </div>
                   </div>
                 ))}
              </div>
            </div>
          )}

          {activeTab === "AUDIT_LOGS" && (
            <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8">
               <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black text-slate-900">Sistem İşlem Logları</h3>
                  <button className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 rounded-2xl font-black text-[10px] tracking-widest hover:bg-red-600 hover:text-white transition-all">
                     <AlertTriangle className="w-4 h-4" />
                     GÜVENLİK ANALİZİ
                  </button>
               </div>

               <div className="overflow-hidden rounded-[2.5rem] border border-slate-50">
                  <table className="w-full text-left border-collapse">
                     <thead>
                        <tr className="bg-slate-50">
                           <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">KULLANICI</th>
                           <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">İŞLEM</th>
                           <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">HEDEF</th>
                           <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">TARİH</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50">
                        {logs.map((log) => (
                           <tr key={log.id} className="hover:bg-indigo-50/30 transition-colors">
                              <td className="p-6 flex items-center gap-3">
                                 <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400"><User className="w-4 h-4" /></div>
                                 <span className="font-bold text-sm text-slate-700">{log.user}</span>
                              </td>
                              <td className="p-6 text-sm font-black text-indigo-600">{log.action}</td>
                              <td className="p-6 text-sm text-slate-400 font-medium">{log.target}</td>
                              <td className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">{format(log.date, 'dd MMM HH:mm')}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, icon: Icon, label, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "w-full flex items-center gap-4 p-5 rounded-3xl font-black text-sm transition-all text-left",
        active ? "bg-slate-900 text-white shadow-2xl scale-105" : "bg-white text-slate-400 hover:bg-slate-50"
      )}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}
