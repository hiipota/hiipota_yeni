"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { 
  ChevronLeft, BarChart3, TrendingUp, AlertTriangle, 
  DollarSign, Loader2, Download, Filter, 
  Calendar, PieChart, Info, ShieldAlert
} from "lucide-react";
import { clsx } from "clsx";
import { useMockEmail } from "@/context/MockEmailContext";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, Cell,
  PieChart as RePieChart, Pie
} from 'recharts';
import { toast } from "sonner";
import { Send } from "lucide-react";

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function OvertimeReportsPage() {
  const { data: session } = useSession();
  const { sendMockEmail } = useMockEmail();
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [reports, setReports] = useState<any>({
    summary: [],
    limits: [],
    costs: [],
    anomalies: []
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/overtime/reports?type=summary").then(r => r.json()),
      fetch("/api/overtime/reports?type=limits").then(r => r.json()),
      fetch("/api/overtime/reports?type=cost").then(r => r.json()),
      fetch("/api/overtime/reports?type=anomaly").then(r => r.json())
    ]).then(([summary, limits, cost, anomaly]) => {
      setReports({
        summary: summary.reports || [],
        limits: limits.reports || [],
        costs: cost.reports || [],
        anomalies: anomaly.reports || []
      });
      setLoading(false);
    });
  }, []);

  const handlePayrollExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/overtime/payroll/export?month=4&year=2026");
      if (res.ok) {
        toast.success("Puantaj verileri ERP sistemine başarıyla kuyruğa alındı.");
        
        // Mock Mail Popup Gönder
        sendMockEmail({
          to: "ik-yonetici@teknopark.com",
          subject: "Nisan 2026 Puantaj Aktarımı Hakkında",
          body: `Sayın Yetkili,\n\nNisan 2026 dönemine ait onaylı fazla mesai puantaj verileri LOGO ERP sistemine başarıyla aktarılmıştır.\n\nToplam Kayıt: ${reports.summary.length}\nDurum: Başarılı\n\nİyi çalışmalar.`
        });
      } else {
        toast.error("Aktarım sırasında bir hata oluştu.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>;

  return (
    <div className="space-y-6 pb-12">
      {/* Başlık */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/panel/overtime" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-7 h-7 text-indigo-600" />
              Fazla Mesai Analizleri
            </h1>
            <p className="text-slate-500 text-sm">Şirket genelinde mesai verimliliği ve maliyet raporları.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePayrollExport}
            disabled={exporting}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-2xl font-black text-xs hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {exporting ? "Aktarılıyor..." : "Puantajı ERP'ye Aktar"}
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/5 text-slate-700 dark:text-slate-200 rounded-2xl font-black text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm">
            <Download className="w-4 h-4" /> Raporu İndir (PDF)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Departman Bazlı Maliyet Dağılımı */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm">
          <h3 className="font-black text-slate-800 dark:text-white flex items-center gap-2 mb-6">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            Departman Bazlı Tahmini Maliyet
          </h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={reports.costs}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="department" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#94a3b8', fontWeight: 600}} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="totalCost" name="Maliyet (₺)" radius={[6, 6, 0, 0]}>
                  {reports.costs.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Limit İhlali Uyarıları */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-4">
          <h3 className="font-black text-slate-800 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            Limit İhlali & Kritik Çalışanlar
          </h3>
          <div className="space-y-3">
            {reports.limits.length > 0 ? reports.limits.map((item: any) => (
              <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className={clsx(
                    "w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs",
                    item.status === "CRITICAL" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                  )}>
                    {item.totalHours.toFixed(0)}s
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-800">{item.name}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">{item.department}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={clsx(
                    "text-[10px] font-black px-2 py-1 rounded-lg uppercase",
                    item.status === "CRITICAL" ? "bg-red-500 text-white" : "bg-amber-500 text-white"
                  )}>
                    {item.status === "CRITICAL" ? "LİMİT AŞILDI" : "YAKLAŞTI"}
                  </span>
                  <p className="text-[10px] text-slate-400 font-bold mt-1">Kalan: {item.remaining.toFixed(1)}s</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-12">
                <Info className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-xs text-slate-400 font-medium">Şu an için limit aşımı bulunmuyor.</p>
              </div>
            )}
          </div>
        </div>

        {/* Anomali Tespit Logları */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm">
          <h3 className="font-black text-slate-800 dark:text-white flex items-center gap-2 mb-6">
            <ShieldAlert className="w-5 h-5 text-indigo-600" />
            Yapay Zeka Anomali Tespiti
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reports.anomalies.map((a: any) => (
              <div key={a.id} className="p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">Şüpheli İşlem</span>
                  <span className="text-[10px] font-bold text-slate-400">{new Date(a.date).toLocaleDateString('tr-TR')}</span>
                </div>
                <p className="text-xs font-bold text-slate-700 leading-relaxed italic">"{a.details}"</p>
                <div className="flex items-center gap-2 pt-2">
                  <div className="px-2 py-1 bg-white rounded-lg border border-indigo-100 text-[10px] font-black text-indigo-700">
                    TALEP: {a.plannedHours} SAAT
                  </div>
                </div>
              </div>
            ))}
            {reports.anomalies.length === 0 && (
              <div className="col-span-full py-8 text-center text-slate-400 text-xs font-medium italic">
                Herhangi bir anomali tespit edilmedi.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
