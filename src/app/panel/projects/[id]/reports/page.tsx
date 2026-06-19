"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import { 
  ArrowLeft, BarChart3, PieChart, TrendingUp, 
  Clock, CheckCircle2, AlertCircle, Calendar,
  Download, FileText, User as UserIcon
} from "lucide-react";
import { useRouter } from "next/navigation";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell, PieChart as RePieChart, Pie 
} from "recharts";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function ProjectReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { data: session } = useSession();

  useEffect(() => {
    if (!session) return;
    const tenantParam = session.user.tenantId ? `tenantId=${session.user.tenantId}` : "";

    fetch(`/api/reports/projects?${tenantParam}`)
      .then(res => {
        if (!res.ok) throw new Error("Yüklenemedi");
        return res.json();
      })
      .then(data => {
        const projReport = Array.isArray(data) ? data.find((p: any) => p.id === id) : null;
        setReport(projReport);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Rapor yüklenemedi");
        setLoading(false);
      });
  }, [id, session]);

  const exportToExcel = async () => {
    if (!report) return;
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet([
      { "Proje Adı": report.proje_adi, "Toplam Görev": report.totalTasks, "Tamamlanan": report.completedTasks, "Geciken": report.delayedTasks, "İlerleme %": report.completionRate, "Toplam Süre (Dakika)": report.totalTimeMinutes }
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rapor");
    XLSX.writeFile(wb, `${report.proje_adi}_Rapor.xlsx`);
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-slate-400 dark:text-slate-500 uppercase italic tracking-widest bg-slate-50 dark:bg-slate-950 min-h-screen">Rapor Hazırlanıyor...</div>;
  if (!report) return <div className="p-20 text-center text-red-500 font-black tracking-widest bg-slate-50 dark:bg-slate-950 min-h-screen">RAPOR BULUNAMADI</div>;

  const chartData = [
    { name: "Tamamlanan", value: report.completedTasks, color: "#10b981" },
    { name: "Geciken", value: report.delayedTasks, color: "#ef4444" },
    { name: "Devam Eden", value: report.totalTasks - report.completedTasks - report.delayedTasks, color: "#6366f1" },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-10 animate-in fade-in duration-500 min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => router.back()}
            className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-white/5 flex items-center justify-center text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
             <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight uppercase italic flex items-center gap-3">
               <BarChart3 className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
               Proje Sağlığı: {report.proje_adi}
             </h1>
             <p className="text-slate-500 dark:text-slate-400 font-medium italic">Gerçek zamanlı performans analizi ve veri dökümü.</p>
          </div>
        </div>
        
        <button 
          onClick={exportToExcel}
          className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-white/5 rounded-2xl font-black text-[11px] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm uppercase tracking-widest italic shrink-0"
        >
          <Download className="w-4 h-4" /> EXCEL'E AKTAR
        </button>
      </div>

      {/* Main Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "TAMAMLANMA", value: `%${report.completionRate}`, icon: TrendingUp, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-950/20" },
          { label: "TOPLAM GÖREV", value: report.totalTasks, icon: FileText, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-50 dark:bg-blue-950/20" },
          { label: "GECİKEN İŞLER", value: report.delayedTasks, icon: AlertCircle, color: "text-red-600 dark:text-red-450", bg: "bg-red-50 dark:bg-red-950/20" },
          { label: "TOPLAM SÜRE", value: `${Math.round(report.totalTimeMinutes / 60)} SAAT`, icon: Clock, color: "text-amber-600 dark:text-amber-450", bg: "bg-amber-50 dark:bg-amber-950/20" },
        ].map((stat, i) => (
          <div key={i} className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm flex flex-col gap-4">
             <div className={clsx("w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm shrink-0 [&>svg]:w-6 [&>svg]:h-6", stat.bg, stat.color)}>
                <stat.icon />
             </div>
             <div>
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{stat.label}</p>
                <p className={clsx("text-3xl font-black italic", stat.color)}>{stat.value}</p>
             </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Task Distribution Chart */}
        <div className="bg-white dark:bg-slate-900 p-10 rounded-[3rem] border border-gray-100 dark:border-white/5 shadow-sm space-y-8">
           <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">GÖREV DAĞILIMI</h3>
           <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                 <RePieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={80}
                      outerRadius={120}
                      paddingAngle={8}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '1rem', border: 'none', backgroundColor: '#1e293b', color: '#fff', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontWeight: 'bold' }}
                    />
                 </RePieChart>
              </ResponsiveContainer>
           </div>
           <div className="flex justify-center gap-8 flex-wrap">
              {chartData.map(item => (
                <div key={item.name} className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                   <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">{item.name}</span>
                </div>
              ))}
           </div>
        </div>

        {/* Workload Analysis Card */}
        <div className="bg-indigo-50 dark:bg-slate-900 p-10 rounded-[3rem] shadow-sm dark:shadow-xl text-slate-900 dark:text-white border border-indigo-100 dark:border-white/5 flex flex-col justify-between">
           <div className="space-y-4">
              <h3 className="text-xl font-black uppercase italic tracking-tight text-indigo-400">PROJE ANALİZİ</h3>
              <p className="text-slate-400 dark:text-slate-300 font-medium leading-relaxed italic">
                 Projeniz şu anda %{report.completionRate} oranında tamamlandı. 
                 {report.delayedTasks > 0 ? ` ${report.delayedTasks} adet görev termin tarihini geçtiği için proje sağlığı kritik durumda olabilir.` : " Tüm görevler zamanında ilerliyor."}
              </p>
           </div>
           
           <div className="bg-white/80 dark:bg-slate-800/50 p-6 rounded-2xl border border-indigo-100 dark:border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                 <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">İLERLEME SEVİYESİ</span>
                 <span className="text-lg font-black italic">%{report.completionRate}</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-800 h-3 rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-indigo-500 rounded-full transition-all duration-1000"
                   style={{ width: `${report.completionRate}%` }}
                 />
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
