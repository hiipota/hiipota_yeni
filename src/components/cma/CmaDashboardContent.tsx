"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  ClipboardList, CheckCircle2, Clock, BarChart3, 
  Activity, ChevronRight, Mail, Users, Filter,
  BrainCircuit, Send, Search, X, Plus, Settings2,
  ArrowRight, Info, AlertCircle, Eye, Star, TrendingUp,
  ArrowUpRight, Sparkles, Trash2, UserCheck, ShieldCheck,
  Loader2
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";

interface CmaDashboardContentProps {
  initialAnketler: any[];
  stats: any[];
  totalEmployees: number;
  tenantId: string;
  userRole?: string;
  userId?: string;
}

export default function CmaDashboardContent({ 
  initialAnketler, 
  stats, 
  totalEmployees,
  tenantId,
  userRole,
  userId
}: CmaDashboardContentProps) {
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [anketler, setAnketler] = useState(initialAnketler || []);
  const [isNavigating, setIsNavigating] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const isSuperAdmin = userRole === "SUPER_ADMIN";
  const isCompanyAdmin = userRole === "COMPANY_ADMIN";
  const isManagement = isSuperAdmin || isCompanyAdmin;
  
  const normalizedAnketler = anketler.map(a => ({
    ...a,
    durum_lower: (a.durum || "").toLowerCase().trim()
  }));

  const filteredAnketler = normalizedAnketler.filter(anket => {
    const matchesFilter = activeFilter ? anket.durum_lower === activeFilter.toLowerCase() : true;
    const matchesSearch = anket.adi.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const statMap = (stats || []).reduce((acc: Record<string, number>, curr: any) => {
    const key = (curr.durum || "").toLowerCase().trim();
    acc[key] = Number(curr._count);
    return acc;
  }, {} as Record<string, number>);

  const totalAnketCount = anketler.length;

  const handleNavigation = (href: string) => {
    if (isNavigating) return;
    setIsNavigating(true);
    router.push(href);
  };

  const handleAnketClick = (anket: any) => {
    if (isNavigating) return;
    if (anket.type === 'new') {
        handleNavigation(`/panel/surveys?fill=${anket.id}`);
    } else {
        handleNavigation(`/panel/cma/anketler/${anket.id}`);
    }
  };

  const handleDelete = async (id: number) => {
    if (isNavigating) return;
    if (!confirm("Bu anketi ve tüm ilişkili verileri (yanıtlar, raporlar) silmek istediğinize emin misiniz? Bu işlem geri alınamaz.")) return;
    
    setIsNavigating(true);
    try {
      const res = await fetch(`/api/cma/anketler/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Anket başarıyla yok edildi.");
        setAnketler(prev => prev.filter(a => a.id !== id));
      } else {
        toast.error("Silme işlemi başarısız oldu.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Bağlantı hatası.");
    } finally {
      setIsNavigating(false);
    }
  };

  return (
    <div className={clsx("space-y-16 animate-in fade-in duration-1000 pb-32", isNavigating && "pointer-events-none opacity-80 cursor-wait")}>
      {/* Management Header */}
      {isManagement && (
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/5 to-violet-600/5 rounded-[4rem] blur-3xl transition-all duration-1000"></div>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-10 bg-white/80 backdrop-blur-xl p-12 rounded-[4rem] border border-white/50 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] relative z-10 overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-indigo-50 to-violet-50 rounded-full blur-[120px] -mr-40 -mt-40 opacity-40"></div>
            
            <div className="relative z-10 space-y-4">
              <div className="flex items-center gap-3">
                 <div className="w-1.5 h-8 bg-indigo-600 rounded-full shadow-[0_0_15px_rgba(79,70,229,0.5)]"></div>
                 <h1 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter italic uppercase text-slate-900 leading-none">
                    ÇALIŞAN MEMNUNİYETİ <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">ANKETİ</span>
                 </h1>
              </div>
              <div className="flex items-center gap-3 text-slate-400 font-bold italic uppercase text-xs tracking-widest pl-5">
                 <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                 Kurumsal Bağlılık ve Performans Strateji Merkezi
              </div>
            </div>

            <div className="flex items-center gap-6 relative z-10">
               <button 
                 onClick={() => handleNavigation("/panel/cma/raporlar")}
                 className="px-10 py-6 bg-slate-50 text-slate-600 rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm border border-slate-100"
               >
                  EK SORU ANALİZLERİ
               </button>
               <button 
                 onClick={() => handleNavigation("/panel/surveys")}
                 className="group relative inline-flex items-center gap-4 px-12 py-6 bg-slate-900 text-white rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest hover:bg-indigo-600 transition-all shadow-2xl shadow-indigo-900/20"
               >
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-violet-600 opacity-0 group-hover:opacity-100 transition-opacity rounded-[2.5rem]"></div>
                  <span className="relative z-10 flex items-center gap-3">
                     {isNavigating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />} YENİ ANALİZ BAŞLAT
                  </span>
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Intelligence Cards (Only for Management) */}
      {isManagement && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <button 
            onClick={() => setActiveFilter(null)}
            className={clsx(
              "p-12 rounded-[4rem] border transition-all duration-500 text-left group relative overflow-hidden",
              activeFilter === null 
                ? "bg-slate-900 text-white shadow-[0_32px_64px_-16px_rgba(15,23,42,0.4)] scale-105 border-transparent" 
                : "bg-white border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-2"
            )}
          >
            <div className="flex flex-col gap-10 relative z-10">
              <div className={clsx(
                "w-20 h-20 rounded-[2.5rem] flex items-center justify-center transition-all shadow-lg", 
                activeFilter === null ? "bg-indigo-600 text-white" : "bg-slate-50 text-slate-900"
              )}>
                <ClipboardList className="w-10 h-10" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] italic mb-2 text-slate-400">Toplam Proje</p>
                <p className="text-6xl font-black italic tracking-tighter leading-none">{totalAnketCount}</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => setActiveFilter('yayinda')}
            className={clsx(
              "p-12 rounded-[4rem] border transition-all duration-500 text-left group relative overflow-hidden",
              activeFilter === 'yayinda' 
                ? "bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-[0_32px_64px_-16px_rgba(16,185,129,0.4)] scale-105 border-transparent" 
                : "bg-white border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-2"
            )}
          >
            <div className="flex flex-col gap-10 relative z-10">
              <div className={clsx(
                "w-20 h-20 rounded-[2.5rem] flex items-center justify-center transition-all shadow-lg", 
                activeFilter === 'yayinda' ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-600"
              )}>
                <Activity className="w-10 h-10" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] italic mb-2 text-emerald-100">Aktif Veri Akışı</p>
                <p className="text-6xl font-black italic tracking-tighter leading-none">{statMap['yayinda'] || 0}</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => setActiveFilter('taslak')}
            className={clsx(
              "p-12 rounded-[4rem] border transition-all duration-500 text-left group relative overflow-hidden",
              activeFilter === 'taslak' 
                ? "bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-[0_32px_64px_-16px_rgba(245,158,11,0.4)] scale-105 border-transparent" 
                : "bg-white border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-2"
            )}
          >
            <div className="flex flex-col gap-10 relative z-10">
              <div className={clsx(
                "w-20 h-20 rounded-[2.5rem] flex items-center justify-center transition-all shadow-lg", 
                activeFilter === 'taslak' ? "bg-white/20 text-white" : "bg-amber-50 text-amber-600"
              )}>
                <Clock className="w-10 h-10" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] italic mb-2 text-amber-100">Taslak Modu</p>
                <p className="text-6xl font-black italic tracking-tighter leading-none">{statMap['taslak'] || 0}</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => setActiveFilter('bitti')}
            className={clsx(
              "p-12 rounded-[4rem] border transition-all duration-500 text-left group relative overflow-hidden",
              activeFilter === 'bitti' 
                ? "bg-gradient-to-br from-indigo-600 to-violet-800 text-white shadow-[0_32px_64px_-16px_rgba(79,70,229,0.4)] scale-105 border-transparent" 
                : "bg-white border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-2"
            )}
          >
            <div className="flex flex-col gap-10 relative z-10">
              <div className={clsx(
                "w-20 h-20 rounded-[2.5rem] flex items-center justify-center transition-all shadow-lg", 
                activeFilter === 'bitti' ? "bg-white/20 text-white" : "bg-indigo-50 text-indigo-600"
              )}>
                <BarChart3 className="w-10 h-10" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] italic mb-2 text-indigo-100">Arşivlenen Sonuçlar</p>
                <p className="text-6xl font-black italic tracking-tighter leading-none">{statMap['bitti'] || 0}</p>
              </div>
            </div>
          </button>
        </div>
      )}

      {/* Strategic List Area */}
      <div className="space-y-12" ref={listRef}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-10 border-b border-slate-100">
           <div className="space-y-2">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-1 bg-indigo-600 rounded-full"></div>
                 <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter italic leading-none">
                   {!isManagement ? "BANA ATANAN ANALİZLER" : activeFilter ? `${activeFilter.toUpperCase()} ANALİZLER` : "STRATEJİK ANALİZ MERKEZİ"}
                 </h3>
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase italic tracking-[0.2em] pl-16">
                 {filteredAnketler.length} ANALİZ PROJESİ LİSTELENİYOR
              </p>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="relative group">
                 <Search className="w-6 h-6 absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-600 transition-colors" />
                 <input 
                   type="text" 
                   placeholder="Proje ismine göre filtreleyin..."
                   value={searchTerm}
                   onChange={(e) => setSearchTerm(e.target.value)}
                   className="pl-16 pr-10 py-6 bg-white border border-slate-100 rounded-[3rem] text-[11px] font-black uppercase italic outline-none focus:ring-[12px] focus:ring-indigo-500/5 focus:border-indigo-500 w-96 shadow-sm transition-all placeholder:text-slate-300"
                 />
              </div>
              {activeFilter && (
                <button 
                  onClick={() => setActiveFilter(null)}
                  className="p-6 bg-slate-900 text-white rounded-[2rem] hover:bg-rose-600 transition-all shadow-xl"
                >
                   <X className="w-6 h-6" />
                </button>
              )}
           </div>
        </div>

        <div className="grid grid-cols-1 gap-10">
           {filteredAnketler.length === 0 ? (
             <div className="bg-white p-40 rounded-[5rem] border-2 border-dashed border-slate-100 flex flex-col items-center text-center space-y-8">
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                   <AlertCircle className="w-12 h-12" />
                </div>
                <div className="space-y-3">
                   <p className="text-slate-900 font-black uppercase text-2xl italic tracking-tighter">Henüz Bir Analiz Atanmamış</p>
                   <p className="text-slate-400 font-bold uppercase text-[10px] italic tracking-widest">Katılmanız gereken aktif bir analiz projesi bulunmamaktadır.</p>
                </div>
             </div>
           ) : (
             filteredAnketler.map((anket: any) => {
               const katilimci = Number(anket.katilimci_sayisi || 0);
               const oran = totalEmployees > 0 ? Math.min(100, Math.round((katilimci / totalEmployees) * 100)) : 0;
               
               return (
                 <div key={anket.id} className="bg-white p-2 rounded-[5rem] border border-slate-100 shadow-[0_10px_40px_rgba(0,0,0,0.03)] hover:shadow-[0_40px_80px_rgba(0,0,0,0.12)] transition-all duration-700 group relative overflow-hidden">
                    <div className="bg-white p-12 rounded-[4.5rem] flex flex-col xl:flex-row xl:items-center justify-between gap-12 relative z-10">
                       <div className="flex items-center gap-10 flex-1">
                          <div className={clsx(
                            "w-32 h-32 rounded-[3.5rem] flex items-center justify-center shadow-2xl transition-all group-hover:scale-110 duration-700",
                            anket.durum_lower === 'yayinda' ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-white" : 
                            anket.durum_lower === 'taslak' ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white" : "bg-slate-900 text-white shadow-slate-900/20"
                          )}>
                            {anket.isAssigned ? <UserCheck className="w-16 h-16" /> : anket.durum_lower === 'yayinda' ? <Activity className="w-16 h-16" /> : anket.durum_lower === 'taslak' ? <Clock className="w-16 h-16" /> : <BarChart3 className="w-16 h-16" />}
                          </div>
                          
                          <div className="space-y-4">
                             <div className="flex items-center gap-3">
                                <span className={clsx(
                                  "text-[9px] font-black uppercase px-6 py-2 rounded-full italic tracking-widest shadow-sm",
                                  anket.isAssigned ? (anket.userStatus === 'tamamlandi' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-indigo-50 text-indigo-600 border border-indigo-100") :
                                  anket.durum_lower === 'yayinda' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : 
                                  anket.durum_lower === 'taslak' ? "bg-amber-50 text-amber-600 border border-amber-100" : "bg-slate-50 text-slate-500 border border-slate-100"
                                )}>
                                  {anket.isAssigned ? (anket.userStatus === 'tamamlandi' ? "TAMAMLANDI" : "KATILIM BEKLİYOR") : anket.durum.toUpperCase()}
                                </span>
                                <span className="text-[11px] font-bold text-slate-300 italic uppercase tracking-tighter">{anket.donem}</span>
                             </div>
                             <h4 className="text-4xl font-black text-slate-900 italic uppercase tracking-tighter leading-none group-hover:text-indigo-600 transition-colors duration-500">{anket.adi}</h4>
                             
                             {isManagement && (
                               <div className="flex items-center gap-6">
                                  <div className="flex items-center gap-2">
                                     <Users className="w-5 h-5 text-slate-200" />
                                     <span className="text-xs font-black italic text-slate-400 uppercase tracking-tighter">{katilimci} Yanıt</span>
                                  </div>
                                  {anket.ortalama_skor > 0 && (
                                    <div className="flex items-center gap-2">
                                       <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                                       <span className="text-xs font-black italic text-slate-900 uppercase tracking-tighter">{Number(anket.ortalama_skor).toFixed(1)} / 5.0</span>
                                    </div>
                                  )}
                               </div>
                             )}
                          </div>
                       </div>

                       {isManagement && (
                        <div className="w-full xl:w-72 space-y-4">
                           <div className="flex justify-between items-end px-1">
                              <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Katılım Oranı</p>
                              <p className="text-2xl font-black text-indigo-600 italic tracking-tighter">%{oran}</p>
                           </div>
                           <div className="h-4 bg-slate-50 rounded-full p-1 border border-slate-100 shadow-inner">
                              <div 
                                className={clsx("h-full rounded-full transition-all duration-1000", anket.durum_lower === 'yayinda' ? "bg-emerald-500" : "bg-indigo-600 shadow-[0_0_10px_rgba(79,70,229,0.5)]")} 
                                style={{ width: `${oran}%` }}
                              ></div>
                           </div>
                        </div>
                       )}

                       <div className="flex items-center gap-6">
                          {isManagement ? (
                            <>
                              <button 
                                onClick={() => handleNavigation(anket.type === 'new' ? `/panel/surveys?id=${anket.id}` : `/panel/cma/anketler/${anket.id}`)}
                                disabled={isNavigating}
                                className="group/btn flex items-center gap-6 px-12 py-8 bg-slate-50 hover:bg-slate-900 text-slate-900 hover:text-white rounded-[3.5rem] transition-all duration-500 shadow-inner border border-slate-100 disabled:opacity-50"
                              >
                                 <div className="space-y-1">
                                    <p className="text-[10px] font-black uppercase italic tracking-widest opacity-40 group-hover/btn:opacity-100 text-left">Analiz Detayı</p>
                                    <p className="text-xs font-black uppercase italic tracking-widest text-left">İncelemeye Git</p>
                                 </div>
                                 <ArrowRight className="w-8 h-8 group-hover/btn:translate-x-2 transition-transform duration-500" />
                              </button>
                              
                              <button 
                                onClick={() => handleNavigation(anket.type === 'new' ? `/panel/surveys?id=${anket.id}&tab=results` : `/panel/cma/anketler/${anket.id}?tab=analiz`)}
                                disabled={isNavigating || (anket.type !== 'new' && !anket.hasAiReport)}
                                className={clsx(
                                  "w-24 h-24 rounded-[3.5rem] flex items-center justify-center transition-all shadow-[0_20px_40px_-10px_rgba(79,70,229,0.4)] hover:scale-110 duration-500",
                                  (anket.type === 'new' || anket.hasAiReport) ? "bg-indigo-600 text-white hover:bg-violet-700" : "bg-slate-100 text-slate-300 cursor-not-allowed opacity-50"
                                )}
                                title={(anket.type === 'new' || anket.hasAiReport) ? "AI Raporunu Görüntüle" : "Henüz AI Raporu Oluşturulmamış"}
                               >
                                  <Eye className="w-12 h-12" />
                               </button>

                              {isSuperAdmin && (
                                <button 
                                  onClick={() => handleDelete(anket.id)}
                                  className="w-24 h-24 rounded-[3.5rem] bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all shadow-sm border border-rose-100 hover:scale-110 duration-500"
                                  title="Anketi ve Tüm Verileri Sil"
                                >
                                   <Trash2 className="w-10 h-10" />
                                </button>
                              )}
                            </>
                          ) : (
                            <button 
                              onClick={() => handleNavigation(anket.type === 'new' ? `/panel/surveys?fill=${anket.id}` : `/panel/cma/anket/${anket.hash}`)}
                              disabled={isNavigating || anket.userStatus === 'tamamlandi'}
                              className={clsx(
                                "flex items-center gap-6 px-16 py-8 rounded-[3.5rem] transition-all duration-500 shadow-xl font-black text-sm uppercase italic tracking-widest",
                                anket.userStatus === 'tamamlandi' ? "bg-emerald-100 text-emerald-700 opacity-60" : "bg-indigo-600 text-white hover:bg-slate-900 hover:scale-105"
                              )}
                            >
                               {anket.userStatus === 'tamamlandi' ? "ANALİZ TAMAMLANDI" : "ANALİZE KATIL"}
                               <ChevronRight className="w-8 h-8" />
                            </button>
                          )}
                       </div>
                    </div>
                 </div>
               );
             })
           )}
        </div>
      </div>
    </div>
  );
}
