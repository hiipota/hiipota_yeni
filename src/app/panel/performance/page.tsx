"use client";

import { useEffect, useState } from "react";
import { 
  Trophy, Target, Users, TrendingUp, 
  Plus, Search, Filter, ChevronRight,
  Star, CheckCircle2, Clock, BarChart3,
  Calendar, Zap, ArrowUpRight, Loader2,
  MoreVertical, Edit, Trash
} from "lucide-react";
import { useSession } from "next-auth/react";
import { 
  ResponsiveContainer, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip,
  Cell, PieChart, Pie, AreaChart, Area
} from "recharts";
import { clsx } from "clsx";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import PremiumLoader from "@/components/PremiumLoader";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

const GOAL_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444"];

export default function PerformancePage() {
  const { data: session } = useSession();
  const [goals, setGoals] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("GOALS"); // GOALS, REVIEWS, FEEDBACK

  const isAdmin = session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [goalsRes, reviewsRes, statsRes] = await Promise.all([
        fetch("/api/performance?type=goals"),
        fetch("/api/performance?type=reviews"),
        fetch("/api/performance")
      ]);
      
      let goalsData = { data: [] };
      let reviewsData = { data: [] };
      let statsData = { stats: null };

      if (goalsRes.ok) goalsData = await goalsRes.json();
      if (reviewsRes.ok) reviewsData = await reviewsRes.json();
      if (statsRes.ok) statsData = await statsRes.json();
      
      setGoals(goalsData.data || []);
      setReviews(reviewsData.data || []);
      setStats(statsData.stats);
    } catch (err) {
      console.error("Performance fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return <PremiumLoader />;
  }

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="PERFORMANS & HEDEFLER"
          subtitle="Bireysel ve kurumsal hedeflerinizi takip edin, yetkinliklerinizi geliştirin ve başarıya odaklanın."
          icon={<Trophy className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => console.log("Search:", q)}
          searchPlaceholder="Hedef veya değerlendirme ara..."
          rightContent={
            <div className="flex items-center gap-3">
              <button className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-[9px] font-black uppercase italic transition-all flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5" />
                2026-Q1 DÖNEMİ
              </button>
              <button className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group">
                <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                <span>Yeni Hedef Ekle</span>
              </button>
            </div>
          }
        />
      </div>

      {stats && (
        <div id="module-stats" className="-mt-4">
          <DashboardStats 
            isSuperAdmin={isAdmin}
            stats={[
              {
                id: 'avg_score',
                title: 'Ortalama Skor',
                value: stats.averageScore.toFixed(1),
                subtitle: 'Genel Ortalama',
                icon: <Star className="w-5 h-5" />,
                colorClass: 'bg-indigo-600',
                detailType: 'table'
              },
              {
                id: 'completed_goals',
                title: 'Tamamlanan Hedefler',
                value: goals.filter((g:any) => g.progress === 100).length,
                subtitle: `${goals.length} Toplam Hedef`,
                icon: <Target className="w-5 h-5" />,
                colorClass: 'bg-emerald-600',
                detailType: 'table'
              },
              {
                id: 'active_reviews',
                title: 'Aktif Değerlendirme',
                value: reviews.filter((r:any) => r.status === 'DRAFT').length,
                subtitle: 'Devam Eden Süreçler',
                icon: <Users className="w-5 h-5" />,
                colorClass: 'bg-amber-500',
                detailType: 'table'
              },
              {
                id: 'success_rate',
                title: 'Başarı Oranı',
                value: '%88',
                subtitle: 'Geçen Döneme Göre +%4',
                icon: <TrendingUp className="w-5 h-5" />,
                colorClass: 'bg-blue-500',
                detailType: 'performance',
                perfValue: 88
              }
            ]}
          />
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main Content Area */}
        <div className="flex-1 space-y-8">
          <div className="flex border-b border-slate-200 dark:border-white/5 gap-8 mb-6">
            {[
              { id: "GOALS", label: "HEDEFLERİM", icon: Target },
              { id: "REVIEWS", label: "DEĞERLENDİRMELER", icon: Star },
              { id: "FEEDBACK", label: "GERİ BİLDİRİMLER", icon: Zap }
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  "pb-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative italic flex items-center gap-2",
                  activeTab === tab.id ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                {tab.label}
                {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full"></div>}
              </button>
            ))}
          </div>

          {activeTab === "GOALS" && (
            <div className="grid gap-6">
              {goals.map((goal, idx) => (
                <div key={goal.id} className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:scale-[1.01] transition-all group overflow-hidden relative">
                  <div className="flex flex-col md:flex-row md:items-center gap-8">
                    {/* Goal Progress Ring Placeholder / Visual */}
                    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-slate-50" />
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" 
                          strokeDasharray={2 * Math.PI * 40}
                          strokeDashoffset={2 * Math.PI * 40 * (1 - goal.progress / 100)}
                          className={clsx("transition-all duration-1000", GOAL_COLORS[idx % GOAL_COLORS.length])}
                        />
                      </svg>
                      <span className="absolute text-xl font-black text-slate-900">{goal.progress}%</span>
                    </div>

                    <div className="flex-1 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">OKV / STRATEJİK HEDEF</span>
                            {goal.dueDate && (
                              <span className="flex items-center gap-1.5 text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full uppercase tracking-widest">
                                <Clock className="w-3.5 h-3.5" />
                                {format(new Date(goal.dueDate), 'dd MMM yyyy', { locale: tr })}
                              </span>
                            )}
                          </div>
                          <h3 className="text-2xl font-black text-slate-900 group-hover:text-indigo-600 transition-colors">{goal.title}</h3>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AĞIRLIK</p>
                          <p className="text-xl font-black text-slate-700">%{goal.weight}</p>
                        </div>
                      </div>
                      <p className="text-sm text-slate-400 font-medium line-clamp-2 leading-relaxed">{goal.description}</p>
                    </div>

                    <div className="flex gap-2">
                       <button className="p-4 bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-2xl transition-all"><Edit className="w-5 h-5" /></button>
                       <button className="p-4 bg-slate-50 text-slate-400 hover:bg-red-600 hover:text-white rounded-2xl transition-all"><MoreVertical className="w-5 h-5" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {goals.length === 0 && <EmptyState icon={Target} title="Hedef Bulunamadı" desc="Henüz bu dönem için bir hedef tanımlaması yapılmamış." />}
            </div>
          )}

          {activeTab === "REVIEWS" && (
            <div className="grid gap-6">
              {reviews.map((review) => (
                <div key={review.id} className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 font-black text-xl shrink-0">
                      {review.overallScore ? Number(review.overallScore).toFixed(1) : '?'}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{review.period} DÖNEMİ</span>
                        <span className={clsx(
                          "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                          review.status === 'FINALIZED' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        )}>
                          {review.status === 'FINALIZED' ? 'TAMAMLANDI' : 'TASLAK'}
                        </span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900">Yıllık Performans Değerlendirmesi</h4>
                      <p className="text-xs text-slate-400 font-medium">Değerlendiren: {review.reviewer?.firstName} {review.reviewer?.lastName}</p>
                    </div>
                  </div>
                  <button className="p-4 bg-indigo-600 text-white rounded-2xl hover:scale-105 transition-all shadow-lg shadow-indigo-100">
                    <ArrowUpRight className="w-6 h-6" />
                  </button>
                </div>
              ))}
              {reviews.length === 0 && <EmptyState icon={Users} title="Değerlendirme Yok" desc="Henüz sonuçlanmış bir performans değerlendirmeniz bulunmuyor." />}
            </div>
          )}
        </div>

        {/* Right Sidebar - Insights */}
        <div className="lg:w-96 space-y-8">
          <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                Yetkinlik Dağılımı
              </h3>
              <p className="text-xs text-slate-400 font-medium">Temel yetkinlik bazlı performansınız</p>
            </div>

            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { name: 'Teknik', score: 85 },
                  { name: 'Liderlik', score: 65 },
                  { name: 'İletişim', score: 90 },
                  { name: 'Analitik', score: 75 },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 800}}
                  />
                  <Bar dataKey="score" radius={[8, 8, 8, 8]}>
                    {[0,1,2,3].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={GOAL_COLORS[index % GOAL_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4">
               <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ÖNERİLEN EĞİTİMLER</h4>
               {[
                 { title: "Liderlik 101", desc: "Takım yönetimi ve vizyon.", icon: Zap },
                 { title: "İleri Veri Analizi", desc: "Python ve SQL temelleri.", icon: BarChart3 },
               ].map((edu, idx) => (
                 <div key={idx} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl group cursor-pointer hover:bg-indigo-600 transition-all">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                      <edu.icon className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-800 group-hover:text-white">{edu.title}</p>
                      <p className="text-[10px] text-slate-400 font-medium group-hover:text-indigo-100">{edu.desc}</p>
                    </div>
                 </div>
               ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


function EmptyState({ icon: Icon, title, desc }: any) {
  return (
    <div className="text-center py-20 bg-white rounded-[4rem] border-4 border-slate-50 border-dashed">
      <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
        <Icon className="w-10 h-10 text-slate-200" />
      </div>
      <h3 className="text-2xl font-black text-slate-400">{title}</h3>
      <p className="text-slate-400 font-medium mt-2">{desc}</p>
    </div>
  );
}
