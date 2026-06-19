"use client";

import { useState, useEffect } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from "recharts";
import { 
  TrendingUp, Users, PieChart as PieIcon, CreditCard, 
  Sparkles, Download, Calendar, ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { useSession } from "next-auth/react";

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#06b6d4'];

export default function AnalyticsDashboard() {
  const { data: session } = useSession();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reports/analytics")
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="p-12 text-center text-slate-400 italic">Veriler hazırlanıyor...</div>;

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight italic uppercase">Analitik ve İstatistikler</h1>
          <p className="text-xs text-slate-400 font-bold uppercase mt-1">Şirket genelindeki verilerin görsel özeti</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-indigo-600 text-white rounded-2xl font-black text-xs hover:bg-black dark:hover:bg-indigo-700 transition-all uppercase italic shadow-lg">
          <Download className="w-4 h-4" /> Raporu Dışa Aktar
        </button>
      </div>

      {/* Top Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Toplam Personel", value: data.deptData.reduce((s: any, d: any) => s + d.value, 0), icon: <Users />, color: "text-indigo-600 bg-indigo-50" },
          { label: "Aylık Büyüme", value: "+4%", icon: <TrendingUp />, color: "text-emerald-600 bg-emerald-50" },
          { label: "Gider Özeti", value: "₺" + data.expenseData.reduce((s: any, d: any) => s + d.value, 0).toLocaleString(), icon: <CreditCard />, color: "text-amber-600 bg-amber-50" },
          { label: "Aktif Departman", value: data.deptData.length, icon: <PieIcon />, color: "text-blue-600 bg-blue-50" },
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm">
             <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${stat.color}`}>
                {stat.icon}
             </div>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
             <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1">{stat.value}</h3>
          </div>
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Trend Chart */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm">
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase italic mb-8 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-500" /> Personel Değişim Trendi
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trendData}>
                <defs>
                  <linearGradient id="colorHired" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                  itemStyle={{fontSize: '12px', fontWeight: 900}}
                />
                <Area type="monotone" dataKey="hired" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorHired)" />
                <Area type="monotone" dataKey="left" stroke="#f43f5e" strokeWidth={3} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Dept Distribution */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm">
          <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase italic mb-8 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-indigo-500" /> Departman Dağılımı
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.deptData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.deptData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Legend iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 700, textTransform: 'uppercase'}} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AI Insights & Expenses */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Expense Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm">
           <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase italic mb-8 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-indigo-500" /> Masraf Analizi (Kategori Bazlı)
          </h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.expenseData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700}} />
                <Tooltip 
                   cursor={{fill: '#f8fafc'}}
                   contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="value" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Insights */}
        <div className="bg-slate-100 dark:bg-slate-900 p-8 rounded-[3rem] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-xl relative overflow-hidden">
           <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/20 blur-3xl"></div>
           <h3 className="text-xs font-black text-indigo-400 uppercase tracking-[0.2em] italic mb-6 flex items-center gap-2 relative z-10">
            <Sparkles className="w-4 h-4 animate-pulse" /> Hiipota Insights
          </h3>
          <div className="space-y-6 relative z-10">
             <div className="flex gap-3">
                <ArrowUpRight className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-xs font-bold italic text-slate-600 dark:text-slate-300">
                  <span className="text-slate-900 dark:text-white">Büyüme:</span> Yazılım departmanı son 3 ayda %20 büyüdü.
                </p>
             </div>
             <div className="flex gap-3">
                <ArrowDownRight className="w-5 h-5 text-rose-400 shrink-0" />
                <p className="text-xs font-bold italic text-slate-600 dark:text-slate-300">
                  <span className="text-slate-900 dark:text-white">Maliyet:</span> Seyahat giderleri geçen aya göre %15 arttı.
                </p>
             </div>
             <div className="flex gap-3">
                <Calendar className="w-5 h-5 text-blue-400 shrink-0" />
                <p className="text-xs font-bold italic text-slate-600 dark:text-slate-300">
                  <span className="text-slate-900 dark:text-white">Planlama:</span> Önümüzdeki ay 4 personelin yıllık izin dönemi başlıyor.
                </p>
             </div>
             
             <button className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 rounded-2xl text-[10px] font-black uppercase italic transition-all mt-4 border border-indigo-500/20 dark:border-white/10 text-white">
                Detaylı AI Analizi Oluştur
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}
