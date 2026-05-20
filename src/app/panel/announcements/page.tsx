"use client";

import { useEffect, useState } from "react";
import { 
  Megaphone, Search, AlertCircle, CheckCircle2, 
  AlertTriangle, Eye, Clock, Plus, 
  ChevronRight, Bookmark, MessageSquare, 
  Share2, Hash, User, ShieldCheck,
  TrendingUp, Calendar, Filter, Star, Layout
} from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

const CATEGORIES = [
  { id: "PUBLISHED", label: "Yayınlananlar", icon: Megaphone },
  { id: "DRAFT", label: "Taslaklar", icon: Bookmark, color: "text-amber-600 bg-amber-50" },
  { id: "URGENT", label: "Acil", icon: AlertTriangle, color: "text-red-600 bg-red-50" },
  { id: "UNREAD", label: "Okunmayanlar", icon: AlertCircle, color: "text-blue-600 bg-blue-50" },
];

export default function AnnouncementsPage() {
  const { data: session } = useSession();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("PUBLISHED");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [search, setSearch] = useState("");
  const router = useRouter();

  const isAdmin = session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "COMPANY_ADMIN";

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch("/api/announcements");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredAnnouncements = announcements.filter(a => {
    const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (activeCategory === "PUBLISHED") return a.status === "PUBLISHED";
    if (activeCategory === "DRAFT") return a.status === "DRAFT";
    if (activeCategory === "URGENT") return a.priority === "URGENT";
    if (activeCategory === "UNREAD") return !a.isRead && a.status === 'PUBLISHED';
    return true;
  });

  const unreadCount = announcements.filter(a => !a.isRead && a.status === 'PUBLISHED').length;
  const urgentCount = announcements.filter(a => a.priority === 'URGENT' && a.status === 'PUBLISHED').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="DUYURULAR & İLETİŞİM"
          subtitle="Kurumsal duyuruları takip edin, önemli gelişmeleri kaçırmayın ve ekip içi iletişimi güçlendirin."
          icon={<Megaphone className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => setSearch(q)}
          searchPlaceholder="Duyurularda ara..."
          rightContent={
            <div className="flex items-center gap-3">
              {isAdmin && (
                <>
                <button 
                  onClick={() => router.push("/panel/announcements/settings")}
                  className="p-3 bg-white hover:bg-slate-50 text-slate-400 hover:text-indigo-600 rounded-2xl border border-slate-100 shadow-sm transition-all"
                  title="Ayarlar"
                >
                  <Filter className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => router.push("/panel/announcements/new")}
                  className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group active:scale-95"
                >
                  <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                  <span>YENİ DUYURU</span>
                </button>
                </>
              )}
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-12">
        <DashboardStats 
          isSuperAdmin={isAdmin}
          stats={[
            {
              id: 'total_ann',
              title: 'Toplam Duyuru',
              value: announcements.length,
              subtitle: 'Yayımlanan Akış',
              icon: <Megaphone className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'unread_ann',
              title: 'Okunmayanlar',
              value: unreadCount,
              subtitle: 'İşlem Bekleyen',
              icon: <AlertCircle className="w-5 h-5" />,
              colorClass: unreadCount > 0 ? 'bg-blue-600' : 'bg-slate-500',
              detailType: 'table'
            },
            {
              id: 'urgent_ann',
              title: 'Kritik Duyurular',
              value: urgentCount,
              subtitle: 'Acil Kodlu',
              icon: <AlertTriangle className="w-5 h-5" />,
              colorClass: urgentCount > 0 ? 'bg-rose-600' : 'bg-slate-500',
              detailType: 'table'
            },
            {
              id: 'reach_rate',
              title: 'Erişim Oranı',
              value: '%94',
              subtitle: 'Ortalama Etkileşim',
              icon: <TrendingUp className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'performance',
              perfValue: 94
            }
          ]}
        />
      </div>

      <div className="flex border-b border-slate-200 dark:border-white/5 gap-8 mb-6 overflow-x-auto no-scrollbar">
        {CATEGORIES.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveCategory(tab.id)}
            className={clsx(
              "pb-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative italic flex items-center gap-2 shrink-0",
              activeCategory === tab.id ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"
            )}
          >
            <tab.icon className={clsx("w-3.5 h-3.5", activeCategory === tab.id ? "text-indigo-500" : "text-slate-400")} />
            {tab.label}
            {activeCategory === tab.id && <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full"></div>}
          </button>
        ))}
        <div className="flex-1"></div>
        <div className="flex p-1 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5 h-fit mb-3">
          <button onClick={() => setViewMode("grid")} className={clsx("p-2 rounded-lg transition-all", viewMode === "grid" ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm" : "text-slate-400")}>
            <Layout className="w-4 h-4" />
          </button>
          <button onClick={() => setViewMode("table")} className={clsx("p-2 rounded-lg transition-all", viewMode === "table" ? "bg-white dark:bg-slate-800 text-indigo-600 shadow-sm" : "text-slate-400")}>
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-400 font-black text-[10px] tracking-widest uppercase">Akış Yükleniyor</p>
          </div>
        ) : filteredAnnouncements.length === 0 ? (
          <div className="py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-50 dark:bg-white/5 rounded-[2rem] flex items-center justify-center mx-auto text-slate-300">
               <Search className="w-8 h-8" />
            </div>
            <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest italic">Herhangi bir duyuru bulunamadı.</p>
          </div>
        ) : viewMode === "table" ? (
          <div className="bg-white dark:bg-slate-900/50 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden">
             <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5">
                   <tr>
                      <th className="px-6 py-5 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em] italic">TARİH</th>
                      <th className="px-6 py-5 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em] italic">KATEGORİ</th>
                      <th className="px-6 py-5 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em] italic">BAŞLIK</th>
                      <th className="px-6 py-5 font-black text-slate-400 text-[10px] uppercase tracking-[0.2em] italic text-right">DURUM</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                   {filteredAnnouncements.map((ann) => (
                      <tr 
                        key={ann.id} 
                        onClick={() => router.push(`/panel/announcements/${ann.id}`)}
                        className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer group"
                      >
                         <td className="px-6 py-4 text-slate-500 font-black text-[11px] italic uppercase">
                            {format(new Date(ann.createdAt), 'dd.MM.yyyy')}
                         </td>
                         <td className="px-6 py-4">
                            <span className="px-3 py-1 bg-slate-100 dark:bg-white/10 rounded-lg text-[9px] font-black text-slate-500 uppercase italic">
                               {ann.category || 'GENEL'}
                            </span>
                         </td>
                         <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                               {ann.isPinned && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />}
                               {!ann.isRead && ann.status === 'PUBLISHED' && <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full shrink-0 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />}
                               <span className="font-black text-slate-800 dark:text-white text-[11px] italic uppercase group-hover:text-indigo-600 transition-colors">{ann.title}</span>
                            </div>
                         </td>
                         <td className="px-6 py-4 text-right">
                            <span className={clsx(
                              "px-3 py-1 rounded-lg text-[9px] font-black uppercase italic tracking-widest",
                              ann.priority === 'URGENT' ? "bg-red-500 text-white" : (ann.isRead ? "bg-slate-100 text-slate-400" : "bg-indigo-100 text-indigo-600")
                            )}>
                               {ann.priority === 'URGENT' ? 'KRİTİK' : (ann.isRead ? 'OKUNDU' : 'YENİ')}
                            </span>
                         </td>
                      </tr>
                   ))}
                </tbody>
             </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredAnnouncements.map((announcement) => (
              <div 
                key={announcement.id} 
                onClick={() => router.push(`/panel/announcements/${announcement.id}`)}
                className={clsx(
                  "bg-white dark:bg-slate-900/50 rounded-[3rem] border-2 p-8 transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between",
                  announcement.isPinned ? "border-amber-100 dark:border-amber-500/20 shadow-xl shadow-amber-100/20" : 
                  (announcement.isRead ? "border-slate-50 dark:border-white/5" : "border-indigo-100 dark:border-indigo-500/20 shadow-xl shadow-indigo-100/20")
                )}
              >
                {announcement.isPinned && (
                   <div className="absolute -top-1 -right-1 w-12 h-12 bg-amber-500 flex items-center justify-center rounded-bl-3xl shadow-lg">
                      <Star className="w-5 h-5 text-white fill-white" />
                   </div>
                )}
                
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 flex flex-col items-center justify-center border border-slate-100 dark:border-white/10 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-500 shadow-sm">
                      <span className="text-xs font-black">{format(new Date(announcement.createdAt), 'dd')}</span>
                      <span className="text-[8px] font-black uppercase opacity-60">{format(new Date(announcement.createdAt), 'MMM')}</span>
                    </div>
                    <div className="flex gap-2">
                       {announcement.requiresConfirmation && (
                          <span className={clsx(
                             "px-3 py-1 rounded-lg text-[8px] font-black uppercase italic flex items-center gap-1 shadow-sm",
                             announcement.isConfirmed ? "bg-emerald-500 text-white" : "bg-indigo-50 text-indigo-600 border border-indigo-100"
                          )}>
                             <ShieldCheck className="w-3 h-3" />
                             {announcement.isConfirmed ? 'ONAYLANDI' : 'ONAY BEKLİYOR'}
                          </span>
                       )}
                       <span className="px-3 py-1 bg-slate-100 dark:bg-white/10 text-slate-500 text-[8px] font-black uppercase italic rounded-lg">
                          {announcement.category || 'GENEL'}
                       </span>
                       {announcement.priority === 'URGENT' && (
                          <span className="px-3 py-1 bg-red-500 text-white text-[8px] font-black uppercase italic rounded-lg animate-pulse">ACİL</span>
                       )}
                    </div>
                  </div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white italic uppercase leading-tight group-hover:text-indigo-600 transition-colors">
                    {announcement.title}
                  </h3>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-50 dark:border-white/5 flex items-center justify-between">
                   <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400">
                         <User className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[9px] font-black text-slate-400 uppercase italic">YÖNETİM</span>
                   </div>
                   <div className="flex items-center gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-slate-300">
                           <MessageSquare className="w-3.5 h-3.5" />
                           <span className="text-[10px] font-black">{announcement._count?.comments || 0}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-300">
                           <Star className={clsx("w-3.5 h-3.5", announcement.isLiked ? "text-amber-500 fill-amber-500" : "")} />
                           <span className="text-[10px] font-black">{announcement._count?.likes || 0}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-300">
                           <Eye className="w-3.5 h-3.5" />
                           <span className="text-[10px] font-black">{announcement._count?.logs || 0}</span>
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-300 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                   </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-gradient-to-r from-indigo-600 to-violet-700 p-10 rounded-[3.5rem] text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
        <div className="space-y-2 relative z-10">
          <h4 className="text-2xl font-black uppercase tracking-tight italic">HİİPOTA Insights</h4>
          <p className="text-indigo-100 font-medium italic">Duyurularınızın erişim oranını ve çalışan etkileşimini buradan takip edin.</p>
        </div>
        <div className="flex gap-12 relative z-10">
          <div className="text-center">
            <p className="text-5xl font-black italic">%94</p>
            <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mt-2">ERİŞİM</p>
          </div>
          <div className="text-center">
            <p className="text-5xl font-black italic">12.4s</p>
            <p className="text-[10px] font-black text-indigo-200 uppercase tracking-widest mt-2">OKUMA</p>
          </div>
        </div>
      </div>
    </div>
  );
}
