"use client";

import { useEffect, useState } from "react";
import { 
  Trophy, Users, Zap, Search, Plus, 
  Filter, ChevronRight, Star, Clock, 
  BarChart3, Calendar, ArrowUpRight, 
  Loader2, Settings, Send, CheckCircle2,
  AlertCircle, ExternalLink, BrainCircuit, LayoutGrid, ShieldCheck
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function Performance360Page() {
  const router = useRouter();
  const { data: session } = useSession();
  const [periods, setPeriods] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("TASKS"); // TASKS, MANAGEMENT

  const isAdmin = session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "HR_ADMIN" || session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [periodsRes, tasksRes, statsRes] = await Promise.all([
        fetch("/api/performance/360/periods"),
        fetch("/api/performance/360/tasks"),
        fetch("/api/performance/360/stats")
      ]);

      let periodsData = [];
      let tasksData = [];
      let statsData = null;

      if (periodsRes.ok) periodsData = await periodsRes.json();
      if (tasksRes.ok) tasksData = await tasksRes.json();
      if (statsRes.ok) statsData = await statsRes.json();

      setPeriods(Array.isArray(periodsData) ? periodsData : []);
      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setStats(statsData);
    } catch (err) {
      console.error("Performance 360 fetch error:", err);
      toast.error("Veriler yüklenirken bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  return (
    <div className="space-y-4 animate-in fade-in duration-1000 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="360° DEĞERLENDİRME MERKEZİ"
          subtitle="Yapay zeka destekli yetkinlik analizi ve çok boyutlu geri bildirim süreçlerini yönetin."
          icon={<Zap className="w-6 h-6 text-indigo-500 animate-pulse" />}
          rightContent={
            <div className="flex items-center gap-3">
              {isAdmin && (
                <Link 
                  href="/panel/performance/360/settings" 
                  className="p-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-xl transition-all"
                >
                  <Settings className="w-4 h-4" />
                </Link>
              )}
              {isAdmin && (
                <Link 
                  href="/panel/performance/360/initiate" 
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group"
                >
                  <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                  <span>Yeni Süreç Başlat</span>
                </Link>
              )}
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isAdmin}
          stats={[
            {
              id: 'feedback_completion',
              title: 'Katılım Oranı',
              value: `%${stats?.completionRate ?? 0}`,
              subtitle: 'Genel Süreç',
              icon: <CheckCircle2 className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'performance',
              perfValue: stats?.completionRate ?? 0
            },
            {
              id: 'pending_feedback_tasks',
              title: 'Bekleyen İşler',
              value: tasks.length,
              subtitle: 'Geri Bildirim',
              icon: <Clock className="w-5 h-5" />,
              colorClass: tasks.length > 0 ? 'bg-amber-500' : 'bg-slate-500',
              detailType: 'table'
            },
            {
              id: 'active_periods',
              title: 'Aktif Dönem',
              value: stats?.activePeriods ?? 0,
              subtitle: 'Devam Eden',
              icon: <Calendar className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'total_participants',
              title: 'Toplam Katılımcı',
              value: stats?.totalParticipants ?? 0,
              subtitle: 'Organizasyon',
              icon: <Users className="w-5 h-5" />,
              colorClass: 'bg-blue-600',
              detailType: 'table'
            }
          ]}
        />
      </div>

      {/* Main Tabs */}
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1 space-y-8">
          <div className="flex p-1.5 bg-slate-100/50 backdrop-blur-md rounded-[2.5rem] w-fit border border-white/50 shadow-inner">
            <TabButton 
              active={activeTab === "TASKS"} 
              onClick={() => setActiveTab("TASKS")} 
              icon={Clock} 
              label="Bekleyen İşlerim" 
            />
            {isAdmin && (
              <TabButton 
                active={activeTab === "MANAGEMENT"} 
                onClick={() => setActiveTab("MANAGEMENT")} 
                icon={Settings} 
                label="Süreç Yönetimi" 
              />
            )}
          </div>

          {activeTab === "TASKS" && (
            <div className="grid gap-6">
              {tasks.map((task) => (
                <Link 
                  href={task.type === 'SELECTION' ? `/panel/performance/360/selection/${task.id}` : `/panel/performance/360/evaluate/${task.id}`}
                  key={task.id} 
                  className="group relative bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all overflow-hidden block cursor-pointer"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
                  
                  <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                      <div className={clsx(
                        "w-16 h-16 rounded-3xl flex items-center justify-center transition-transform group-hover:rotate-12",
                        task.type === 'SELECTION' ? "bg-amber-100 text-amber-600" : "bg-indigo-100 text-indigo-600"
                      )}>
                        {task.type === 'SELECTION' ? <Users className="w-8 h-8" /> : <Star className="w-8 h-8" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{task.period} DÖNEMİ</span>
                          <span className="flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-50 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3" />
                            {format(new Date(task.deadline), 'dd MMM', { locale: tr })}
                          </span>
                        </div>
                        <h3 className="text-2xl font-black text-slate-900">{task.title}</h3>
                        <p className="text-sm text-slate-400 font-medium">Lütfen formu eksiksiz doldurarak sürece katkıda bulunun.</p>
                      </div>
                    </div>
                    
                    <div className="px-8 py-4 bg-slate-900 text-white rounded-[2rem] font-black group-hover:bg-indigo-600 transition-all shadow-lg active:scale-95 flex items-center gap-3">
                      BAŞLA
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>
                </Link>
              ))}
              {tasks.length === 0 && <EmptyState icon={CheckCircle2} title="Tebrikler!" desc="Bekleyen herhangi bir değerlendirme göreviniz bulunmuyor." />}
            </div>
          )}

          {activeTab === "MANAGEMENT" && (
            <div className="grid gap-6">
              {periods?.map((period) => (
                <div key={period.id} className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-400">
                      <Calendar className="w-8 h-8" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AKTİF SÜREÇ</span>
                        <span className="px-3 py-1 rounded-full text-[9px] font-black bg-emerald-50 text-emerald-600 uppercase tracking-widest">DEVAM EDİYOR</span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900">{period.name}</h4>
                      <p className="text-xs text-slate-400 font-medium">{format(new Date(period.startDate), 'dd MMM')} - {format(new Date(period.endDate), 'dd MMM yyyy')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Link 
                      href={`/panel/performance/360/reports?id=${period.id}`}
                      className="p-4 bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-2xl transition-all"
                    >
                      <BarChart3 className="w-5 h-5" />
                    </Link>
                    <Link 
                      href={`/panel/performance/360/monitoring/${period.id}`}
                      className="p-4 bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white rounded-2xl transition-all"
                    >
                      <Users className="w-5 h-5" />
                    </Link>
                    <button 
                      onClick={() => toast.success("Süreç 1 hafta uzatıldı.")}
                      className="p-4 bg-slate-50 text-slate-400 hover:bg-emerald-600 hover:text-white rounded-2xl transition-all"
                    >
                      <Clock className="w-5 h-5" />
                    </button>
                    <button 
                      onClick={() => toast.error("Süreç durduruldu.")}
                      className="p-4 bg-slate-50 text-slate-400 hover:bg-red-600 hover:text-white rounded-2xl transition-all"
                    >
                      <AlertCircle className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="lg:w-96 space-y-8">
          {(session?.user as any)?.aiAssistantEnabled && (
            <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-8 rounded-[3.5rem] shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full -mr-20 -mt-20 group-hover:scale-125 transition-transform duration-1000" />
              <div className="relative z-10 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
                    <BrainCircuit className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-lg font-black text-white">Hiipota.AI Köşesi</h3>
                </div>
                <p className="text-sm text-indigo-100 font-medium leading-relaxed">
                  {stats?.completionRate < 50 
                    ? `"Katılım oranı şu an %${stats.completionRate} seviyesinde. Değerlendirmelerin hızlanması için bir hatırlatma maili gönderilmesi önerilir."`
                    : stats?.pendingEvaluations > 0
                    ? `"Şu an bekleyen ${stats.pendingEvaluations} adet göreviniz var. Bunları tamamlamanız şirket genelindeki analizlerin doğruluğunu artıracaktır."`
                    : `"Tüm görevlerinizi tamamladınız! Harika bir iş çıkardınız, sistem şu an yeni verileri analiz ediyor."`}
                </p>
                <button className="w-full py-4 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-black text-xs transition-all flex items-center justify-center gap-2 border border-white/10 backdrop-blur-md">
                  DETAYLI AI ANALİZİ
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
            <h3 className="text-lg font-black text-slate-900">Hızlı Linkler</h3>
            <div className="space-y-3">
              <Link href={periods.length > 0 ? `/panel/performance/360/reports/talent-map?periodId=${periods[0].id}` : "#"}>
                <QuickLink icon={LayoutGrid} label="Yetenek Haritası (9-Box)" color="indigo" />
              </Link>
              <Link href="/panel/performance/360/succession">
                <QuickLink icon={ShieldCheck} label="Yedekleme Planı (Succession)" color="indigo" />
              </Link>
              <QuickLink icon={BarChart3} label="Rapor Arşivi" color="blue" />
              <QuickLink icon={Users} label="Organizasyon Şeması" color="emerald" />
              <QuickLink icon={AlertCircle} label="Gizlilik Bildirimi (KVKK)" color="amber" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color, trend, onClick }: any) {
  const colors: any = {
    indigo: "bg-indigo-600 text-white shadow-indigo-100",
    amber: "bg-white text-amber-600 border-amber-100 shadow-sm",
    emerald: "bg-white text-emerald-600 border-emerald-100 shadow-sm",
    blue: "bg-white text-blue-600 border-blue-100 shadow-sm",
  };

  return (
    <div 
      onClick={onClick}
      className={clsx(
        "p-8 rounded-[3rem] border-2 transition-all hover:scale-[1.02] flex flex-col justify-between group h-full cursor-pointer active:scale-95", 
        colors[color]
      )}
    >
      <div className="flex items-center justify-between mb-8">
        <div className={clsx("w-12 h-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-12 shadow-sm", color === 'indigo' ? 'bg-white/20' : 'bg-slate-50')}>
          <Icon className="w-6 h-6" />
        </div>
        <div className={clsx("text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest", color === 'indigo' ? 'bg-white/20 text-white' : 'bg-slate-50 text-slate-400')}>
          {trend}
        </div>
      </div>
      <div>
        <p className={clsx("text-[10px] font-black uppercase tracking-[0.2em]", color === 'indigo' ? 'text-indigo-100' : 'text-slate-400')}>{label}</p>
        <h3 className="text-4xl font-black mt-1 tracking-tight">{value}</h3>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex items-center gap-2 px-8 py-4 rounded-[2rem] text-xs font-black transition-all uppercase tracking-widest",
        active ? "bg-white text-slate-900 shadow-xl" : "text-slate-400 hover:text-slate-600"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}

function QuickLink({ icon: Icon, label, color }: any) {
  const colors: any = {
    blue: "text-blue-600 bg-blue-50",
    emerald: "text-emerald-600 bg-emerald-50",
    amber: "text-amber-600 bg-amber-50",
  };
  return (
    <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl group cursor-pointer hover:bg-slate-900 transition-all">
      <div className="flex items-center gap-4">
        <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform", colors[color])}>
          <Icon className="w-5 h-5" />
        </div>
        <span className="text-sm font-black text-slate-700 group-hover:text-white transition-colors">{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-white" />
    </div>
  );
}

function EmptyState({ icon: Icon, title, desc }: any) {
  return (
    <div className="text-center py-20 bg-white rounded-[4rem] border-4 border-slate-50 border-dashed">
      <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
        <Icon className="w-10 h-10 text-slate-200" />
      </div>
      <h3 className="text-2xl font-black text-slate-400 tracking-tight">{title}</h3>
      <p className="text-slate-400 font-medium mt-2">{desc}</p>
    </div>
  );
}
