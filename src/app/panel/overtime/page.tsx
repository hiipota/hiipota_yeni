"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { 
  Plus, Clock, CheckCircle2, AlertCircle, TrendingUp, 
  Users, BarChart3, ArrowUpRight, History, Calendar,
  MoreVertical, ChevronRight, Zap, Scale, Loader2, ArrowRightLeft, Activity
} from "lucide-react";
import { clsx } from "clsx";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer 
} from 'recharts';
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function OvertimeDashboard() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({
    totalHours: 0,
    yearlyLimit: 270,
    usedPercentage: 0,
    pendingApprovals: 0,
    trendData: []
  });

  useEffect(() => {
    // Fetch summary stats and requests
    Promise.all([
      fetch("/api/overtime/pre-approval").then(r => r.json()),
      fetch("/api/overtime/reports?type=summary").then(r => r.json())
    ]).then(([reqData, reportData]) => {
      if (reqData.requests) setRequests(reqData.requests);
      if (reportData.reports) {
        const total = reportData.reports.reduce((acc: number, curr: any) => acc + curr.totalHours, 0);
        setStats(prev => ({
          ...prev,
          totalHours: total,
          usedPercentage: (total / 270) * 100,
          trendData: reportData.reports,
          pendingApprovals: reqData.requests.filter((r: any) => r.status === "PENDING").length
        }));
      }
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>;

  return (
    <div className="space-y-4 pb-12">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="FAZLA MESAI MERKEZI"
          subtitle="Mesai taleplerini, gerçekleşmeleri ve bütçeyi yönetin. Yasal limitleri anlık takip edin."
          icon={<Clock className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              <Link href="/panel/overtime/settings" className="p-2 bg-white/5 border border-white/10 text-white/70 hover:text-white rounded-xl transition-all">
                <BarChart3 className="w-4 h-4" />
              </Link>
              <Link 
                href="/panel/overtime/request" 
                className="flex items-center gap-2 px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all group"
              >
                <Plus className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                <span>Ön Onay Talebi</span>
              </Link>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={session?.user?.role === "SUPER_ADMIN"}
          stats={[
            {
              id: 'yearly_usage',
              title: 'Yıllık Kullanım',
              value: `${stats.totalHours.toFixed(1)} Sa`,
              subtitle: `/ 270 Saat Limit`,
              icon: <Scale className="w-5 h-5" />,
              colorClass: stats.usedPercentage > 80 ? 'bg-rose-600' : 'bg-indigo-600',
              detailType: 'performance',
              perfValue: Math.min(100, stats.usedPercentage)
            },
            {
              id: 'pending_ov',
              title: 'Bekleyen Onaylar',
              value: stats.pendingApprovals,
              subtitle: 'Onay Bekleyen Talep',
              icon: <Zap className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'compliance_rate',
              title: 'Yasal Uyum',
              value: '%100',
              subtitle: 'Muvafakatnameler Tam',
              icon: <CheckCircle2 className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'avg_overtime',
              title: 'Ortalama Mesai',
              value: '14.2 Sa',
              subtitle: 'Personel Başına',
              icon: <Activity className="w-5 h-5" />,
              colorClass: 'bg-blue-500',
              detailType: 'table'
            }
          ]}
        />
      </div>

      {/* Grafik & Son Hareketler */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Mesai Trendi Grafiği */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-slate-800">Mesai Trendi</h3>
                <p className="text-xs text-slate-400">Aylık toplam mesai saati dağılımı</p>
              </div>
            </div>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.trendData}>
                <defs>
                  <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}} />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                  itemStyle={{fontSize: '12px', fontWeight: 'bold'}}
                />
                <Area type="monotone" dataKey="totalHours" name="Toplam Saat" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorHours)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Son Talepler */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-800 flex items-center gap-2">
              <History className="w-5 h-5 text-slate-400" />
              Son Hareketler
            </h3>
            <Link href="/panel/overtime/list" className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Tümü</Link>
          </div>
          
          <div className="space-y-3">
            {requests.slice(0, 5).map((req: any) => (
              <div key={req.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl hover:bg-slate-100 transition-colors group">
                <div className={clsx(
                  "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                  req.status === "APPROVED" ? "bg-emerald-100 text-emerald-600" : 
                  req.status === "PENDING" ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600"
                )}>
                  {req.status === "APPROVED" ? <CheckCircle2 className="w-5 h-5" /> : 
                   req.status === "PENDING" ? <Clock className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black text-slate-800 truncate">{req.employee.firstName} {req.employee.lastName}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-slate-400 font-bold">{new Date(req.requestedDate).toLocaleDateString('tr-TR')}</span>
                    <span className="w-1 h-1 rounded-full bg-slate-200" />
                    <span className="text-[10px] font-black text-slate-500">{req.plannedHours} Saat</span>
                  </div>
                </div>
                <button className="p-1.5 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-white text-slate-400">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            ))}
            {requests.length === 0 && (
              <div className="text-center py-8">
                <Calendar className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">Henüz bir hareket bulunmuyor.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
