"use client";

import { useEffect, useState } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from "recharts";
import { 
  ClipboardList, Clock, CheckCircle2, AlertTriangle, 
  ArrowLeft, BarChart3, PieChart as PieIcon, TrendingUp
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function TicketReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/tickets/reports")
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading || !data) return <div className="p-20 text-center font-black animate-pulse text-slate-500 uppercase tracking-widest italic">Raporlar Hazırlanıyor...</div>;

  const statusColors: any = {
    "OPEN": "#3b82f6",
    "IN_PROGRESS": "#f59e0b",
    "RESOLVED": "#10b981",
    "CLOSED": "#64748b",
    "CANCELLED": "#ef4444"
  };

  const slaData = [
    { name: "SLA DAHİLİ", value: data.slaStats.withinSla, color: "#10b981" },
    { name: "SLA DIŞI", value: data.slaStats.overSla, color: "#ef4444" }
  ].filter(d => d.value > 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => router.back()}
            className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-all shadow-sm dark:shadow-xl"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter uppercase italic flex items-center gap-4">
              <BarChart3 className="w-10 h-10 text-indigo-600" />
              Talep Analiz Raporları
            </h1>
            <p className="text-slate-500 font-bold italic">SLA performansı, kategori bazlı yoğunluk ve talep durumları.</p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/80 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
             <CheckCircle2 className="w-20 h-20 text-emerald-400" />
          </div>
          <p className="text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-1">SLA BAŞARI ORANI</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-slate-900 dark:text-white italic">
              {data.slaStats.total > 0 ? Math.round((data.slaStats.withinSla / data.slaStats.total) * 100) : 0}%
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-4 italic font-bold">Son 30 güne ait veriler baz alınmıştır.</p>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl group">
          <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] mb-1">TOPLAM TALEP</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-slate-900 dark:text-white italic">
              {data.statusCounts.reduce((a: any, b: any) => a + b._count, 0)}
            </span>
            <span className="text-[10px] text-slate-500 mb-2 font-bold uppercase italic">Adet</span>
          </div>
          <div className="mt-4 h-1 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
             <div className="h-full bg-indigo-600 w-full animate-[pulse_2s_infinite]" />
          </div>
        </div>

        <div className="bg-white/80 dark:bg-slate-900/50 p-8 rounded-[2.5rem] border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl group">
          <p className="text-[10px] font-black text-amber-400 uppercase tracking-[0.2em] mb-1">AÇIK TALEPLER</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-slate-900 dark:text-white italic">
              {data.statusCounts.find((s: any) => s.status === "OPEN")?._count || 0}
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-4 italic font-bold">Hemen aksiyon bekleyen talepler.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SLA Pie Chart */}
        <div className="bg-white/80 dark:bg-slate-900/30 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800/60 shadow-sm dark:shadow-2xl">
          <h3 className="text-xs font-black text-slate-400 mb-8 flex items-center gap-2 uppercase tracking-[0.3em] italic">
            <PieIcon className="w-5 h-5 text-indigo-500" /> SLA Performans Dağılımı
          </h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slaData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={8}
                  dataKey="value"
                >
                  {slaData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}
                  itemStyle={{ color: '#0f172a', fontWeight: 'bold', fontSize: '12px' }}
                />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Bar Chart */}
        <div className="bg-white/80 dark:bg-slate-900/30 p-10 rounded-[3rem] border border-slate-200 dark:border-slate-800/60 shadow-sm dark:shadow-2xl">
          <h3 className="text-xs font-black text-slate-400 mb-8 flex items-center gap-2 uppercase tracking-[0.3em] italic">
            <TrendingUp className="w-5 h-5 text-amber-500" /> Kategori Bazlı Talep Yoğunluğu
          </h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryStats} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#cbd5e1" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={100} fontSize={10} fontWeight="bold" stroke="#64748b" />
                <Tooltip 
                  cursor={{ fill: 'rgba(79, 70, 229, 0.05)' }}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '1rem' }}
                />
                <Bar dataKey="count" radius={[0, 8, 8, 0]} barSize={32}>
                  {data.categoryStats.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill="#4f46e5" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
