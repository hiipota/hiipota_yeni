"use client";

import { useEffect, useState } from "react";
import { 
  Receipt, TrendingUp, DollarSign, PieChart as PieChartIcon, 
  Map as MapIcon, Calendar, ArrowLeft, BarChart3,
  Users, Building2, Briefcase, ChevronRight,
  Download, Filter, Share2, Printer
} from "lucide-react";
import Link from "next/link";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area 
} from "recharts";
import { clsx } from "clsx";
import StatCard from "@/components/StatCard";

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

export default function ExpenseReportsPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      const res = await fetch("/api/expenses/stats");
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin"></div>
    </div>
  );

  const categoryData = data?.summary?.map((s: any, idx: number) => ({
    name: s.category || "Diğer",
    value: s._count,
    amount: s._sum.amount,
    color: COLORS[idx % COLORS.length]
  })) || [];

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* Navigation */}
      <Link 
        href="/panel/expense" 
        className="inline-flex items-center gap-2 text-slate-400 hover:text-emerald-600 transition-all font-black text-xs uppercase tracking-widest group"
      >
        <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-emerald-200 group-hover:bg-emerald-50">
          <ArrowLeft className="w-4 h-4" />
        </div>
        Modüle Dön
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-[2rem] flex items-center justify-center shadow-sm dark:shadow-2xl">
              <PieChartIcon className="w-8 h-8 text-emerald-600 dark:text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Harcama Analitiği</h1>
              <p className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-1">Stratejik Finansal Raporlama v4.0</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
           <button className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-emerald-600 transition-all shadow-sm">
             <Printer className="w-5 h-5" />
           </button>
           <button className="p-4 bg-white border border-slate-100 rounded-2xl text-slate-400 hover:text-emerald-600 transition-all shadow-sm">
             <Share2 className="w-5 h-5" />
           </button>
           <button className="flex items-center gap-3 px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-xl shadow-emerald-100 hover:bg-emerald-700 dark:hover:bg-slate-800 transition-all">
             <Download className="w-5 h-5" />
             DIŞA AKTAR
           </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Toplam Onaylanan" 
          value={`₺${(data?.thisMonthTotal || 0).toLocaleString('tr-TR')}`} 
          trend="+%12.4" 
          icon={<DollarSign />} 
          color="emerald"
          href="/panel/expense"
        />
        <StatCard 
          title="Bekleyen Masraf" 
          value={(data?.summary?.find((s:any) => s.status === 'PENDING')?._count || 0).toString()} 
          subtitle="İnceleme bekliyor"
          icon={<Calendar />} 
          color="amber"
          href="/panel/expense"
        />
        <StatCard 
          title="Ortalama Harcama" 
          value="₺1.240" 
          subtitle="Fiş başına"
          icon={<TrendingUp />} 
          color="indigo"
        />
        <StatCard 
          title="En Çok Harcayan" 
          value="Satis Dep." 
          subtitle="Pazarlama & Temsil"
          icon={<Users />} 
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Trend Analysis */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-white/5 shadow-sm dark:shadow-xl">
           <div className="flex items-center justify-between mb-10">
              <div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Dönemsel Gider Dağılımı</h3>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Harcamaların aylık bazdaki hacimsel değişimi</p>
              </div>
              <div className="flex gap-2 p-1.5 bg-slate-50 rounded-2xl">
                 <button className="px-4 py-2 bg-white rounded-xl text-xs font-black shadow-sm">6 AY</button>
                 <button className="px-4 py-2 text-xs font-black text-slate-400">1 YIL</button>
              </div>
           </div>
           <div className="h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.trend || []}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} dy={15} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12, fontWeight: 700}} dx={-15} />
                  <Tooltip 
                    contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontWeight: 800, padding: '20px'}}
                  />
                  <Area type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={5} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Category Breakdown */}
        <div className="bg-slate-100 dark:bg-slate-900 p-10 rounded-[3.5rem] text-slate-900 dark:text-white shadow-sm dark:shadow-2xl relative overflow-hidden border border-slate-200 dark:border-slate-800">
           <div className="relative z-10 space-y-8">
              <div>
                <h3 className="text-2xl font-black tracking-tight">Kategori Analizi</h3>
                <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Harcama türlerine göre ağırlıklar</p>
              </div>
              
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="amount"
                    >
                      {categoryData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-4">
                 {categoryData.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-white/60 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/5 group hover:bg-white dark:hover:bg-white/10 transition-all">
                       <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{backgroundColor: item.color}}></div>
                          <span className="text-sm font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest">{item.name}</span>
                       </div>
                       <span className="text-sm font-black">₺{item.amount.toLocaleString('tr-TR')}</span>
                    </div>
                 ))}
              </div>
           </div>
        </div>
      </div>

      {/* Location Heatmap Section */}
      <div className="bg-white dark:bg-slate-900 p-10 rounded-[3.5rem] border border-slate-100 dark:border-white/5 shadow-sm dark:shadow-xl overflow-hidden relative group">
          <div className="flex items-center justify-between mb-8">
             <div>
               <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Harcama Lokasyon Haritası</h3>
               <p className="text-slate-500 dark:text-slate-400 font-medium text-sm">Tüm masrafların coğrafi dağılımı (Saha Analizi)</p>
             </div>
             <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                <MapIcon className="w-7 h-7" />
             </div>
          </div>
          
          <div className="h-[500px] bg-slate-50 rounded-[2.5rem] relative overflow-hidden border-2 border-slate-100 shadow-inner group-hover:border-blue-200 transition-colors">
              <iframe
                width="100%"
                height="100%"
                frameBorder="0"
                style={{ border: 0 }}
                src={`https://maps.google.com/maps?q=41.0082,28.9784&t=k&z=10&ie=UTF8&iwloc=&output=embed`}
                allowFullScreen
              ></iframe>
          </div>
      </div>
    </div>
  );
}

