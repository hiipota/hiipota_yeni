"use client";

import { useState, useEffect } from "react";
import {
  BarChart3, FileText, Users, Building2,
  Loader2, ArrowLeft, Clock, AlertTriangle,
  CheckCircle2, Mail, Zap, TrendingUp,
  PieChart, Layers
} from "lucide-react";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import ModuleBanner from "@/components/ModuleBanner";
import AdvancedTable, { type ColumnDef } from "@/components/AdvancedTable";

export default function OnboardingReportsPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState("missingByType");

  const router = useRouter();
  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const [tenants, setTenants] = useState<any[]>([]);
  const [showTenantPicker, setShowTenantPicker] = useState(false);
  const activeTenantId = isSuperAdmin
    ? searchParams.get("tenantId")
    : (session?.user as any)?.tenantId;
  const activeTenantName = tenants.find((t: any) => t.id === activeTenantId)?.name || "";

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants || []));
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const url = "/api/onboarding/reports" + (activeTenantId ? `?tenantId=${activeTenantId}` : "");
        const res = await fetch(url);
        if (!res.ok) throw new Error("API error");
        const result = await res.json();
        setData(result);
      } catch {
        toast.error("Rapor verileri yüklenemedi");
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [activeTenantId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  const reports = [
    { id: "missingByType", label: "Evrak Türüne Göre Eksiklik", icon: <FileText className="w-4 h-4" />, color: "indigo" },
    { id: "employeeMissing", label: "Personel Eksik Evrakları", icon: <Users className="w-4 h-4" />, color: "rose" },
    { id: "departmentCompliance", label: "Departman Uyum Oranları", icon: <Building2 className="w-4 h-4" />, color: "emerald" },
    { id: "categoryDistribution", label: "Kategori Bazlı Dağılım", icon: <PieChart className="w-4 h-4" />, color: "amber" },
    { id: "overdue", label: "Geciken Süreçler", icon: <AlertTriangle className="w-4 h-4" />, color: "red" },
    { id: "reminderReport", label: "Hatırlatma Mail Raporu", icon: <Mail className="w-4 h-4" />, color: "blue" },
    { id: "uploadSpeed", label: "Evrak Yükleme Hızı", icon: <TrendingUp className="w-4 h-4" />, color: "purple" },
  ];

  /* ── Column Definitions ── */
  const missingByTypeCols: ColumnDef[] = [
    { id: "docName", header: "Evrak Türü", accessor: "documentName", width: 250 },
    { id: "category", header: "Kategori", accessor: "category", width: 120, render: (v: string) => <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-lg text-[9px] font-black uppercase">{v}</span> },
    { id: "count", header: "Eksik Sayısı", accessor: "missingCount", width: 120, render: (v: number) => <span className={clsx("text-xs font-black", v > 0 ? "text-rose-600" : "text-emerald-600")}>{v}</span> },
  ];

  const companyCol: ColumnDef = { id: "company", header: "Şirket", accessor: "companyName", width: 160, render: (v: string) => <span className="px-2 py-0.5 bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 rounded-lg text-[9px] font-black uppercase">{v || "—"}</span> };

  const employeeMissingCols: ColumnDef[] = [
    { id: "name", header: "Ad Soyad", accessor: "fullName", width: 180 },
    ...(isSuperAdmin ? [companyCol] : []),
    { id: "dept", header: "Departman", accessor: "department", width: 140 },
    { id: "title", header: "Ünvan", accessor: "title", width: 140 },
    { id: "progress", header: "İlerleme", accessor: "progress", width: 120, render: (v: number) => (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
          <div className={clsx("h-full rounded-full", v >= 50 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${v}%` }} />
        </div>
        <span className="text-[10px] font-black text-slate-600">%{v}</span>
      </div>
    )},
    { id: "missing", header: "Eksik Evraklar", accessor: (row: any) => row.missingDocs?.join(", "), width: 300, render: (v: string) => <span className="text-[10px] text-rose-500 font-medium">{v || "—"}</span> },
    { id: "total", header: "Toplam Eksik", accessor: "totalMissing", width: 100, render: (v: number) => <span className="text-xs font-black text-rose-600">{v}</span> },
  ];

  const deptComplianceCols: ColumnDef[] = [
    { id: "dept", header: "Departman", accessor: "department", width: 200 },
    { id: "rate", header: "Uyum Oranı", accessor: "complianceRate", width: 160, render: (v: number) => (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
          <div className={clsx("h-full rounded-full", v >= 80 ? "bg-emerald-500" : v >= 50 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${v}%` }} />
        </div>
        <span className={clsx("text-[10px] font-black", v >= 80 ? "text-emerald-600" : v >= 50 ? "text-amber-600" : "text-rose-600")}>%{v}</span>
      </div>
    )},
    { id: "total", header: "Toplam Personel", accessor: "totalEmployees", width: 120 },
  ];

  const categoryDistCols: ColumnDef[] = [
    { id: "cat", header: "Kategori", accessor: "category", width: 180, render: (v: string) => <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 rounded-lg text-[9px] font-black uppercase">{v}</span> },
    { id: "approved", header: "Onaylanan", accessor: "approved", width: 120, render: (v: number) => <span className="text-xs font-black text-emerald-600">{v}</span> },
    { id: "pending", header: "Bekleyen", accessor: "pending", width: 120, render: (v: number) => <span className="text-xs font-black text-amber-600">{v}</span> },
    { id: "submitted", header: "İncelemede", accessor: "submitted", width: 120, render: (v: number) => <span className="text-xs font-black text-blue-600">{v}</span> },
  ];

  const overdueCols: ColumnDef[] = [
    { id: "name", header: "Ad Soyad", accessor: "fullName", width: 180 },
    ...(isSuperAdmin ? [companyCol] : []),
    { id: "hire", header: "İşe Giriş", accessor: "hireDate", width: 120, render: (v: string) => v ? new Date(v).toLocaleDateString("tr-TR") : "—" },
    { id: "days", header: "Gün Sayısı", accessor: "daysSinceHire", width: 120, render: (v: number) => (
      <span className={clsx("px-2 py-0.5 rounded-lg text-[10px] font-black uppercase", v >= 14 ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600")}>{v} gün</span>
    )},
    { id: "progress", header: "İlerleme", accessor: "progress", width: 100, render: (v: number) => <span className="text-[10px] font-black text-rose-600">%{v}</span> },
    { id: "missingCount", header: "Eksik Belge", accessor: "missingDocsCount", width: 100, render: (v: number) => <span className="text-xs font-black text-rose-600">{v}</span> },
  ];

  const reminderCols: ColumnDef[] = [
    { id: "name", header: "Ad Soyad", accessor: "fullName", width: 180 },
    ...(isSuperAdmin ? [companyCol] : []),
    { id: "email", header: "E-posta", accessor: "email", width: 200 },
    { id: "dept", header: "Departman", accessor: "department", width: 140 },
    { id: "progress", header: "İlerleme", accessor: "progress", width: 100, render: (v: number) => <span className="text-[10px] font-black">%{v}</span> },
    { id: "missingCount", header: "Eksik", accessor: "missingDocsCount", width: 80, render: (v: number) => <span className="text-xs font-black text-rose-600">{v}</span> },
    { id: "mailCount", header: "Gönderilen Mail", accessor: "mailCount", width: 130, render: (v: number) => (
      <span className={clsx("px-2 py-0.5 rounded-lg text-[10px] font-black uppercase", v > 3 ? "bg-rose-500/10 text-rose-600" : v > 0 ? "bg-amber-500/10 text-amber-600" : "bg-slate-100 dark:bg-white/10 text-slate-400")}>{v} mail</span>
    )},
  ];

  const uploadSpeedCols: ColumnDef[] = [
    { id: "doc", header: "Evrak Türü", accessor: "documentName", width: 250 },
    { id: "avg", header: "Ort. Teslim Süresi", accessor: "avgDays", width: 180, render: (v: number) => (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden max-w-[100px]">
          <div className={clsx("h-full rounded-full", v <= 3 ? "bg-emerald-500" : v <= 7 ? "bg-amber-500" : "bg-rose-500")} style={{ width: `${Math.min(100, (v / 14) * 100)}%` }} />
        </div>
        <span className={clsx("text-[10px] font-black", v <= 3 ? "text-emerald-600" : v <= 7 ? "text-amber-600" : "text-rose-600")}>{v} gün</span>
      </div>
    )},
  ];

  const getActiveData = () => {
    if (!data) return [];
    switch (activeReport) {
      case "missingByType": return data.missingDocsByType || [];
      case "employeeMissing": return data.employeesWithMissingDocs || [];
      case "departmentCompliance": return data.departmentCompliance || [];
      case "categoryDistribution": return data.categoryDistribution || [];
      case "overdue": return data.overdueOnboardings || [];
      case "reminderReport": return data.reminderReport || [];
      case "uploadSpeed": return data.uploadSpeedReport || [];
      default: return [];
    }
  };

  const getActiveColumns = (): ColumnDef[] => {
    switch (activeReport) {
      case "missingByType": return missingByTypeCols;
      case "employeeMissing": return employeeMissingCols;
      case "departmentCompliance": return deptComplianceCols;
      case "categoryDistribution": return categoryDistCols;
      case "overdue": return overdueCols;
      case "reminderReport": return reminderCols;
      case "uploadSpeed": return uploadSpeedCols;
      default: return [];
    }
  };

  const stats = data?.generalStats;

  return (
    <div className="space-y-4 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner
          title="EVRAK TAKİBİ RAPORLARI"
          subtitle="Evrak eksiklikleri, departman uyum oranları ve hatırlatma istatistikleri."
          icon={<BarChart3 className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-2">
              {isSuperAdmin && (
                <div className="relative">
                  <button onClick={() => setShowTenantPicker(!showTenantPicker)} className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl font-black uppercase text-[10px] italic border border-white/10 flex items-center gap-2 transition-all">
                    <Building2 className="w-4 h-4" />
                    <span>{activeTenantName || "ŞİRKET SEÇ"}</span>
                  </button>
                  {showTenantPicker && (
                    <div className="absolute top-full mt-2 right-0 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl z-[100] p-3 border border-slate-100 dark:border-white/10 animate-in zoom-in-95 duration-200">
                      <div className="space-y-1 max-h-[300px] overflow-y-auto scrollbar-hide">
                        {tenants.map((t: any) => (
                          <button key={t.id} onClick={() => { router.push(`/panel/onboarding/tracking/reports?tenantId=${t.id}`); setShowTenantPicker(false); }}
                            className={clsx("w-full text-left p-3 hover:bg-indigo-50 dark:hover:bg-white/5 rounded-xl text-[10px] font-black uppercase italic transition-all", activeTenantId === t.id ? "bg-indigo-600 text-white" : "text-slate-600 dark:text-slate-400")}>
                            {t.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              <Link
                href="/panel/onboarding/tracking"
                className="px-5 py-2.5 bg-white/80 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white rounded-2xl font-black text-[10px] uppercase italic transition-all flex items-center gap-2 hover:shadow-md"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>EVRAK TAKİBİNE DÖN</span>
              </Link>
            </div>
          }
        />
      </div>

      {/* Summary Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "Toplam Personel", value: stats.total, icon: <Users className="w-4 h-4" />, color: "indigo" },
            { label: "Tamamlanan", value: stats.completed, icon: <CheckCircle2 className="w-4 h-4" />, color: "emerald" },
            { label: "Bekleyen", value: stats.pending, icon: <Clock className="w-4 h-4" />, color: "amber" },
            { label: "Ort. İlerleme", value: `%${stats.avgProgress}`, icon: <TrendingUp className="w-4 h-4" />, color: "blue" },
          ].map((s, i) => (
            <div key={i} className="bg-white dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-xl bg-${s.color}-500/10 flex items-center justify-center text-${s.color}-600`}>{s.icon}</div>
                <span className="text-[9px] font-black text-slate-400 uppercase italic">{s.label}</span>
              </div>
              <p className="text-xl font-black text-slate-900 dark:text-white italic">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {reports.map((r) => (
          <button
            key={r.id}
            onClick={() => setActiveReport(r.id)}
            className={clsx(
              "px-4 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2",
              activeReport === r.id
                ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                : "bg-white dark:bg-white/5 text-slate-500 border border-slate-200 dark:border-white/10 hover:border-indigo-300"
            )}
          >
            {r.icon} {r.label}
          </button>
        ))}
      </div>

      {/* Active Report Table */}
      <AdvancedTable
        tableId={`onboarding_report_${activeReport}`}
        columns={getActiveColumns()}
        data={getActiveData()}
        emptyMessage="Bu rapor için veri bulunamadı"
        pageSize={30}
      />
    </div>
  );
}