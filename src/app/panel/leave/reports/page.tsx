"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  BarChart3, FileText, TrendingUp, AlertTriangle, Wallet, Users, Calendar, 
  Loader2, RefreshCw, ChevronLeft, Download, Filter, Building2,
  PieChart, Activity
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

const MONTHS_TR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const RISK_COLORS: Record<string, string> = {
  "HİÇ İZİN KULLANILMADI": "bg-red-500/10 text-red-500 border-red-500/20",
  "KULLANILMAYAN İZİN RİSKİ": "bg-amber-500/10 text-amber-500 border-amber-500/20",
  "BAKİYE AŞIMI RİSKİ": "bg-orange-500/10 text-orange-500 border-orange-500/20",
};

export default function LeaveReportsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");
  const year = new Date().getFullYear();

  const [activeTab, setActiveTab] = useState<"overview" | "financial" | "trends" | "legal">("overview");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");

  const fetchTenants = async () => {
    if (isSuperAdmin) {
      const res = await fetch("/api/admin/tenants");
      const d = await res.json();
      setTenants(d.tenants || []);
    }
  };

  const fetchReport = async (type: string, tId?: string) => {
    setLoading(true);
    let url = `/api/leave/reports?type=${type}&year=${year}`;
    if (tId) url += `&selectedTenantId=${tId}`;
    
    try {
      const res = await fetch(url);
      const d = await res.json();
      setData(d);
    } catch (e) {
      console.error("Report fetch error", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) fetchTenants();
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isManager) {
      fetchReport(activeTab, selectedTenantId);
    }
  }, [activeTab, isManager, selectedTenantId]);

  const exportToCSV = () => {
    if (!data) return;
    let csvContent = "data:text/csv;charset=utf-8,";
    
    if (activeTab === "overview") {
      csvContent += "Metrik,Deger\n";
      csvContent += `Toplam Talep,${data.summary.totalRequests}\n`;
      csvContent += `Onaylanan,${data.summary.approved}\n`;
      csvContent += `Bekleyen,${data.summary.pending}\n`;
    } else if (activeTab === "financial") {
      csvContent += "Personel,Departman,Gun,Maliyet\n";
      data.financialData.forEach((r: any) => {
        csvContent += `${r.employeeName},${r.department},${r.workingDays},${r.cost}\n`;
      });
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `izin_raporu_${activeTab}_${year}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isManager) return (
    <div className="text-center py-24 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-2xl">
      <AlertTriangle className="w-16 h-16 text-amber-400 mx-auto mb-6 animate-pulse" />
      <h2 className="text-2xl font-black italic tracking-tighter text-slate-900 dark:text-white mb-2">ERİŞİM KISITLANDI</h2>
      <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest italic">Bu sayfaya erişim yetkiniz bulunmamaktadır.</p>
      <Link href="/panel/leave" className="mt-8 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl font-black italic text-xs transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-500/20">
        <ChevronLeft className="w-4 h-4" />
        PANEL'E DÖN
      </Link>
    </div>
  );

  const tabs = [
    { id: "overview", label: "GENEL BAKIŞ", icon: BarChart3, color: "text-blue-500" },
    { id: "financial", label: "FİNANSAL YÜK", icon: Wallet, color: "text-emerald-500" },
    { id: "trends", label: "TRENDLER", icon: TrendingUp, color: "text-purple-500" },
    { id: "legal", label: "YASAL RİSK", icon: AlertTriangle, color: "text-rose-500" },
  ] as const;

  return (
    <div className="space-y-8 pb-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/panel/leave" className="group p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-white/5 hover:border-indigo-500/50 shadow-sm transition-all active:scale-90">
            <ChevronLeft className="w-5 h-5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              <p className="text-[10px] font-black uppercase tracking-widest text-indigo-500 italic">Analytical Overview</p>
            </div>
            <h1 className="text-4xl font-black italic tracking-tighter text-slate-900 dark:text-white leading-none">
              İZİN RAPORLARI <span className="text-slate-300 dark:text-slate-700 font-normal">/ {year}</span>
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isSuperAdmin && (
            <div className="relative group">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              <select 
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="pl-11 pr-10 py-3.5 bg-white dark:bg-slate-800 border border-slate-100 dark:border-white/5 rounded-2xl text-[10px] font-black uppercase italic tracking-wider text-slate-700 dark:text-slate-200 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500/50 transition-all appearance-none cursor-pointer shadow-sm min-w-[200px]"
              >
                <option value="">TÜM ŞİRKETLER</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}

          <button 
            onClick={exportToCSV}
            disabled={!data || loading}
            className="flex items-center gap-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3.5 rounded-2xl font-black italic text-[10px] tracking-wider hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-900/10 disabled:opacity-50 disabled:scale-100"
          >
            <Download className="w-4 h-4" />
            CSV İNDİR
          </button>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-100/50 dark:bg-white/5 p-1.5 rounded-[2rem] border border-slate-100 dark:border-white/5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "flex items-center justify-center gap-3 py-4 rounded-[1.5rem] font-black italic text-[10px] tracking-widest transition-all duration-500 relative overflow-hidden",
                isActive 
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xl shadow-slate-200/50 dark:shadow-none translate-y-[-2px]" 
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-white/5"
              )}
            >
              <Icon className={clsx("w-4 h-4 transition-transform duration-500", isActive && "scale-110", tab.color)} />
              {tab.label}
              {isActive && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-1 bg-indigo-500 rounded-full" />}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 space-y-4">
          <div className="relative">
            <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
            <div className="absolute inset-0 bg-indigo-500/20 blur-xl animate-pulse rounded-full" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic animate-pulse">Veriler Hazırlanıyor...</p>
        </div>
      ) : !data ? (
        <div className="py-32 text-center">
           <BarChart3 className="w-12 h-12 text-slate-200 mx-auto mb-4" />
           <p className="text-slate-400 font-bold italic uppercase text-xs">Veri bulunamadı.</p>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          {/* Overview Content */}
          {activeTab === "overview" && data.summary && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { label: "Toplam Talep", value: data.summary.totalRequests, icon: <FileText className="w-5 h-5"/>, color: "from-blue-500 to-indigo-600", bg: "bg-blue-50 dark:bg-blue-500/5" },
                { label: "Onaylananlar", value: data.summary.approved, icon: <ShieldCheck className="w-5 h-5"/>, color: "from-emerald-500 to-teal-600", bg: "bg-emerald-50 dark:bg-emerald-500/5" },
                { label: "Bekleyenler", value: data.summary.pending, icon: <Clock className="w-5 h-5"/>, color: "from-amber-500 to-orange-600", bg: "bg-amber-50 dark:bg-amber-500/5" },
                { label: "Reddedilenler", value: data.summary.rejected, icon: <XCircle className="w-5 h-5"/>, color: "from-rose-500 to-red-600", bg: "bg-rose-50 dark:bg-rose-500/5" },
                { label: "Aktif Personel", value: data.summary.activeEmployees, icon: <Users className="w-5 h-5"/>, color: "from-slate-700 to-slate-900", bg: "bg-slate-50 dark:bg-white/5" },
                { label: "İzin Kullanmayan", value: data.summary.neverOnLeave, icon: <AlertTriangle className="w-5 h-5"/>, color: "from-orange-500 to-amber-600", bg: "bg-orange-50 dark:bg-orange-500/5" },
              ].map((stat, idx) => (
                <div key={idx} className="premium-card bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm group hover:-translate-y-1 transition-all duration-500">
                  <div className="flex items-start justify-between mb-6">
                    <div className={clsx("p-3.5 rounded-2xl text-white shadow-lg", stat.bg, "bg-gradient-to-br", stat.color)}>
                      {stat.icon}
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 italic">{stat.label}</p>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <h3 className="text-5xl font-black italic tracking-tighter text-slate-900 dark:text-white">{stat.value}</h3>
                    <span className="text-[10px] font-bold text-slate-400 uppercase italic tracking-wider">Kayıt</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Financial Content */}
          {activeTab === "financial" && data.financialData && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="premium-card bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm flex flex-col items-center text-center">
                  <Wallet className="w-10 h-10 text-emerald-500 mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic mb-2">TOPLAM MALİYET</p>
                  <h3 className="text-4xl font-black italic tracking-tighter text-slate-900 dark:text-white">
                    {data.totalCost.toLocaleString("tr-TR")} <span className="text-2xl text-emerald-500">₺</span>
                  </h3>
                </div>
                <div className="premium-card bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm flex flex-col items-center text-center">
                  <Calendar className="w-10 h-10 text-blue-500 mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic mb-2">TOPLAM İZİN GÜNÜ</p>
                  <h3 className="text-4xl font-black italic tracking-tighter text-slate-900 dark:text-white">{data.totalDays}</h3>
                </div>
                <div className="premium-card bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm flex flex-col items-center text-center">
                  <TrendingUp className="w-10 h-10 text-indigo-500 mb-4" />
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic mb-2">ORTALAMA MAAŞ</p>
                  <h3 className="text-4xl font-black italic tracking-tighter text-slate-900 dark:text-white">
                    {Math.round(data.avgSalary).toLocaleString("tr-TR")} <span className="text-2xl text-indigo-500">₺</span>
                  </h3>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-xl overflow-hidden">
                <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
                  <h3 className="text-xs font-black italic tracking-widest text-slate-900 dark:text-white uppercase">Maliyet Dökümü</h3>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    <span className="text-[9px] font-bold text-slate-400">GERÇEK MAAŞ</span>
                  </div>
                </div>
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50/50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5">
                      {["Personel", "Departman", "İş Günü", "Tahmini Maliyet", "Durum"].map((h) => (
                        <th key={h} className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest italic">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {data.financialData.slice(0, 20).map((row: any, i: number) => (
                      <tr key={i} className="group hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        <td className="px-8 py-5">
                          <p className="font-black italic tracking-tight text-slate-900 dark:text-white uppercase text-xs">{row.employeeName}</p>
                        </td>
                        <td className="px-8 py-5 text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase italic">{row.department ?? "GENEL"}</td>
                        <td className="px-8 py-5">
                          <span className="text-sm font-black text-indigo-500">{row.workingDays}</span>
                        </td>
                        <td className="px-8 py-5">
                          <p className="text-sm font-black text-slate-900 dark:text-white tracking-tighter">{row.cost.toLocaleString("tr-TR")} ₺</p>
                        </td>
                        <td className="px-8 py-5">
                          <span className={clsx(
                            "text-[8px] font-black px-3 py-1 rounded-full italic tracking-widest border transition-all group-hover:scale-105",
                            row.hasSalary ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-slate-500/10 text-slate-400 border-slate-500/20"
                          )}>
                            {row.hasSalary ? "DOĞRULANMIŞ" : "ORTALAMA"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Trends Content */}
          {activeTab === "trends" && data.monthlyData && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="premium-card bg-gradient-to-br from-indigo-600 to-purple-700 p-8 rounded-[2.5rem] text-white shadow-2xl shadow-indigo-500/20 flex items-center gap-6 overflow-hidden relative">
                  <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
                  <div className="p-4 bg-white/20 backdrop-blur-xl rounded-[2rem]">
                    <TrendingUp className="w-10 h-10 text-white" />
                  </div>
                  <div className="relative z-10">
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-white/70 italic mb-2">GELECEK AY TAHMİNİ</p>
                    <h3 className="text-5xl font-black italic tracking-tighter mb-1">
                      ~{data.prediction.nextMonthEstimate} <span className="text-xl font-normal opacity-70">TALEP</span>
                    </h3>
                    <p className="text-xs font-bold italic opacity-90">Trend: <span className="uppercase text-emerald-300 underline decoration-2 underline-offset-4">{data.prediction.trend}</span></p>
                  </div>
                </div>

                <div className="premium-card bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm flex items-center gap-6">
                  <div className="p-4 bg-purple-500/10 rounded-[2rem]">
                    <Activity className="w-10 h-10 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 italic mb-2">PİK DÖNEMİ</p>
                    <h3 className="text-3xl font-black italic tracking-tighter text-slate-900 dark:text-white uppercase leading-none">
                      {MONTHS_TR[data.monthlyData.reduce((prev: any, current: any) => (prev.requestCount > current.requestCount) ? prev : current).month - 1]}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 italic mt-1">En yoğun izin talebi ayı</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-2xl p-10">
                <div className="flex items-center justify-between mb-12">
                  <div>
                    <h3 className="text-xl font-black italic tracking-tighter text-slate-900 dark:text-white uppercase leading-none mb-1">Aylık İzin Dağılımı</h3>
                    <p className="text-xs font-bold text-slate-400 italic uppercase tracking-widest">{year} Yılı Analizi</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-indigo-500" />
                      <span className="text-[10px] font-black text-slate-400 italic uppercase">Talep Sayısı</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-end justify-between gap-2 md:gap-4 h-64 relative">
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex flex-col justify-between opacity-5 pointer-events-none">
                    {[1, 2, 3, 4].map(i => <div key={i} className="w-full h-[1px] bg-slate-900 dark:bg-white" />)}
                  </div>
                  
                  {data.monthlyData.map((m: any) => {
                    const max = Math.max(...data.monthlyData.map((d: any) => d.requestCount), 1);
                    const height = (m.requestCount / max) * 100;
                    return (
                      <div key={m.month} className="flex-1 flex flex-col items-center gap-3 group">
                        <div className="relative w-full flex flex-col items-center">
                          <span className="absolute -top-8 text-xs font-black italic text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            {m.requestCount}
                          </span>
                          <div 
                            className={clsx(
                              "w-full max-w-[40px] rounded-2xl transition-all duration-700 relative overflow-hidden group-hover:scale-x-110 shadow-lg shadow-indigo-500/10",
                              m.requestCount > 0 ? "bg-indigo-600" : "bg-slate-100 dark:bg-white/5"
                            )}
                            style={{ height: `${Math.max(height, 5)}%` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest group-hover:text-indigo-500 transition-colors">
                          {MONTHS_TR[m.month - 1]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Legal Risks Content */}
          {activeTab === "legal" && data.legalRisks && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="premium-card bg-white dark:bg-slate-900 p-10 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm text-center">
                  <div className="w-20 h-20 bg-rose-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <AlertTriangle className="w-10 h-10 text-rose-500" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 italic mb-2">KRİTİK RİSKLİ PERSONEL</p>
                  <h3 className="text-6xl font-black italic tracking-tighter text-rose-600">{data.highRiskCount}</h3>
                  <div className="mt-4 inline-flex items-center gap-2 bg-rose-500/10 text-rose-500 px-4 py-2 rounded-full text-[10px] font-black italic uppercase tracking-wider">
                    ACİL EYLEM GEREKİR
                  </div>
                </div>

                <div className="premium-card bg-white dark:bg-slate-900 p-10 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm text-center">
                   <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Users className="w-10 h-10 text-indigo-500" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400 italic mb-2">TOPLAM ANALİZ EDİLEN</p>
                  <h3 className="text-6xl font-black italic tracking-tighter text-slate-900 dark:text-white">{data.legalRisks.length}</h3>
                  <p className="text-xs font-bold text-slate-400 italic mt-4 uppercase tracking-widest">Tüm Şirket Genelinde</p>
                </div>
              </div>

              {data.highRisk.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-2xl overflow-hidden">
                  <div className="px-10 py-6 bg-rose-500 text-white flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <ShieldCheck className="w-8 h-8" />
                      <div>
                        <h3 className="text-xl font-black italic tracking-tighter uppercase leading-none mb-1">Risk Denetimi</h3>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Yasal Mevzuat Uyumluluğu</p>
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {data.highRisk.map((r: any, i: number) => (
                      <div key={i} className="flex flex-col md:flex-row md:items-center gap-6 px-10 py-8 hover:bg-slate-50 dark:hover:bg-white/5 transition-all">
                        <div className="flex-1">
                          <h4 className="text-xl font-black italic tracking-tight text-slate-900 dark:text-white uppercase mb-1">{r.employee.firstName} {r.employee.lastName}</h4>
                          <div className="flex items-center gap-3 text-[10px] font-black text-slate-400 italic uppercase tracking-wider">
                            <Building2 className="w-3 h-3" />
                            {r.employee.department ?? "GENEL"}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 md:justify-center flex-1">
                          {r.risks.map((risk: string) => (
                            <span key={risk} className={clsx("text-[9px] font-black px-4 py-2 rounded-xl border italic tracking-widest", RISK_COLORS[risk] || "bg-slate-500/10 text-slate-400 border-slate-500/20")}>
                              {risk}
                            </span>
                          ))}
                        </div>

                        <div className="text-right flex items-center gap-8 md:min-w-[150px]">
                          <div>
                            <p className="text-3xl font-black italic tracking-tighter text-slate-900 dark:text-white">{r.remaining}</p>
                            <p className="text-[9px] font-black text-slate-400 uppercase italic tracking-widest">KALAN GÜN</p>
                          </div>
                          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
                             <PieChart className="w-6 h-6 text-indigo-500" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

