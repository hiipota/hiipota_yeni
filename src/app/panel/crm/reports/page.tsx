"use client";

import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, AreaChart, Area 
} from 'recharts';
import { 
  PieChart as PieIcon, BarChart3, TrendingUp, Users, 
  Calendar, Download, Filter, Target, Zap, ChevronLeft
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import Link from 'next/link';

export default function CRMReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/crm/reports')
      .then(res => res.json())
      .then(resData => {
        setData(resData);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-[0.5em]">ANALİZ MOTORU ÇALIŞIYOR...</div>;

  return (
    <div className="space-y-8 pb-10">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="PERFORMANS ANALİTİĞİ"
          subtitle="Veriye dayalı stratejiler. Ekibinizin verimliliğini ve satış dönüşümlerini anlık izleyin."
          icon={<BarChart3 className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex gap-3">
               <Link href="/panel/crm" className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all border border-white/10">
                  <ChevronLeft className="w-4 h-4" /> Dashboard'a Dön
               </Link>
               <button className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all">
                  <Download className="w-4 h-4" /> Excel Raporu Al
               </button>
            </div>
          }
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 -mt-10">
        {[
          { label: 'Dönüşüm Oranı', value: `%${data.summary.conversionRate}`, icon: <Target className="w-5 h-5" />, color: 'text-indigo-600', trend: 'Genel Ortalama' },
          { label: 'Kazanılan Ciro', value: `₺${data.summary.totalRevenue.toLocaleString('tr-TR')}`, icon: <TrendingUp className="w-5 h-5" />, color: 'text-emerald-600', trend: 'Toplam Hacim' },
          { label: 'Aktif Adaylar', value: data.summary.totalLeads, icon: <Users className="w-5 h-5" />, color: 'text-blue-600', trend: 'Sıcak Takip' },
          { label: 'Başarı Sayısı', value: data.summary.wonCount, icon: <CheckCircle2 className="w-5 h-5" />, color: 'text-amber-600', trend: 'Kapanan Fırsat' },
        ].map((kpi, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-gray-100 dark:border-white/5 shadow-sm hover:shadow-md transition-shadow">
             <div className="flex items-center gap-3 mb-4">
                <div className={`p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 ${kpi.color}`}>{kpi.icon}</div>
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">{kpi.label}</span>
             </div>
             <div className="flex justify-between items-end">
                <h3 className="text-2xl font-black italic tracking-tighter">{kpi.value}</h3>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{kpi.trend}</span>
             </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Personel Performansı */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm">
           <div className="flex items-center justify-between mb-8">
              <h3 className="text-lg font-black italic uppercase tracking-tighter flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" /> Personel Verimliliği
              </h3>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic">Ciro Bazlı Sıralama</span>
           </div>
           <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.employeePerformance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 900}} width={120} />
                  <Tooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="revenue" name="Ciro (TL)" fill="#4f46e5" radius={[0, 12, 12, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
           </div>
        </div>

        {/* Kaynak Dağılımı */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm">
           <h3 className="text-lg font-black italic uppercase tracking-tighter mb-8 flex items-center gap-2">
             <PieIcon className="w-5 h-5 text-indigo-600" /> Aday Kaynak Analizi
           </h3>
           <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="h-[300px] w-full md:w-1/2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.sourceDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={100}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {data.sourceDistribution.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="w-full md:w-1/2 space-y-4">
                 {data.sourceDistribution.map((source: any, i: number) => (
                   <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-gray-50/50 dark:bg-white/2 border border-gray-100 dark:border-white/5">
                      <div className="flex items-center gap-3">
                         <div className="w-3 h-3 rounded-full shadow-sm" style={{backgroundColor: source.color}} />
                         <span className="text-[11px] font-black uppercase tracking-tight">{source.name}</span>
                      </div>
                      <span className="text-xs font-black text-slate-400 italic">{source.value} Aday</span>
                   </div>
                 ))}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

function CheckCircle2(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}
