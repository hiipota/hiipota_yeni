"use client";
// Force rebuild - 2026-05-10 18:28


import React, { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import {
  Briefcase, Plus, Calendar, Settings, BarChart3, Building2, LayoutTemplate,
  ShieldCheck, Clock, FileText, XCircle, Zap, User, X, Loader2, Search,
  ArrowUpRight
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import SlideDrawer from "@/components/shared/SlideDrawer";
import DashboardStats from "@/components/DashboardStats";
import TenantSelector from "@/components/TenantSelector";

// Sub-components
import RequestsView from "./components/RequestsView";
import PersonnelBalancesView from "./components/PersonnelBalancesView";
import SignedFormTrackingView from "./components/SignedFormTrackingView";
import LeaveTypesView from "./components/LeaveTypesView";
import CompanySettingsView from "./components/CompanySettingsView";
import { CreateLeaveTypeForm, EditMailTemplateForm, LeaveRequestDetail, NewLeaveRequestForm } from "./components/LeaveForms";

type TabType = "requests" | "personnel" | "signed_forms" | "types" | "settings";

export default function LeaveManagementPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<TabType>("requests");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerContent, setDrawerContent] = useState<{ title: string; type: string; data?: any } | null>(null);
  const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
  const [mailSettings, setMailSettings] = useState<any>(null);
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDoc, setSelectedDoc] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);

  // Quick Report States
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [quickReportParams, setQuickReportParams] = useState({ tenantId: '', type: '' });
  const [reportResult, setReportResult] = useState<any[] | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN" || session?.user?.role === "HR_ADMIN";

  useEffect(() => {
    fetchData();
  }, [isSuperAdmin, selectedTenantId]);

  const fetchData = async () => {
    setLoading(true);
    const now = Date.now();
    const tenantQuery = selectedTenantId ? `&tenantId=${selectedTenantId}` : "";
    try {
      const [typesRes, settingsRes, tenantsRes, statsRes] = await Promise.all([
        fetch(`/api/leave/types?active=true&t=${now}${tenantQuery}`, { cache: 'no-store' }),
        fetch(`/api/leave/mail-settings?t=${now}${tenantQuery}`, { cache: 'no-store' }),
        isSuperAdmin ? fetch(`/api/admin/tenants?t=${now}`, { cache: 'no-store' }) : Promise.resolve({ json: () => ({ tenants: [] }), ok: true } as any),
        fetch(`/api/leave/stats?t=${now}${tenantQuery}`, { cache: 'no-store' })
      ]);

      if (typesRes.ok) {
        const d = await typesRes.json();
        setLeaveTypes(d.leaveTypes || []);
      }
      if (settingsRes.ok) {
        const d = await settingsRes.json();
        setMailSettings(d.settings || null);
      }
      if (tenantsRes.ok) {
        const d = await tenantsRes.json();
        setTenants(d.tenants || []);
      }
      if (statsRes.ok) {
        const d = await statsRes.json();
        setStats(d);
      }
    } catch (error) {
      console.error("Data fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickReport = async (tenantId: string, type: string) => {
    if (!tenantId || !type) return;
    setReportLoading(true);
    setReportResult([]); // Trigger modal
    try {
      const res = await fetch(`/api/leave/quick-report?tenantId=${tenantId}&type=${type}`);
      const d = await res.json();
      setReportResult(d.data || []);
    } catch (e) {
      console.error(e);
      setReportResult([]);
    } finally {
      setReportLoading(false);
    }
  };

  const openDrawer = (title: string, type: string, data?: any) => {
    setDrawerContent({ title, type, data });
    setIsDrawerOpen(true);
  };

  const tabs = [
    { id: "requests", name: "İzin Talepleri", icon: Clock },
    ...(isSuperAdmin || isCompanyAdmin || stats?.isApprover ? [
      { id: "personnel", name: (isSuperAdmin || isCompanyAdmin) ? "Personel Bakiyeleri" : "Ekip Bakiyeleri", icon: Briefcase },
    ] : []),
    ...(isSuperAdmin || isCompanyAdmin ? [
      { id: "signed_forms", name: "İmzalı Formlar", icon: ShieldCheck },
      { id: "types", name: "İzin Türleri", icon: LayoutTemplate },
      { id: "settings", name: "Ayarlar", icon: Settings },
    ] : [])
  ];

  const dashboardStats = React.useMemo(() => [
    {
      id: 'pending',
      title: 'Bekleyen Onaylar',
      value: stats?.pendingApprovals || 0,
      subtitle: 'İşlem Bekleyen',
      icon: <Clock className="w-5 h-5" />,
      colorClass: 'bg-amber-500',
      detailType: 'table' as const,
      data: stats?.pendingDetails || [],
      columns: [
        { key: 'employeeName', label: 'PERSONEL' },
        { key: 'company', label: 'ŞİRKET' },
        { key: 'leaveType', label: 'TÜR' },
        { key: 'days', label: 'GÜN' },
        { key: 'startDate', label: 'BAŞLANGIÇ', render: (val: any) => val ? new Date(val).toLocaleDateString("tr-TR") : "-" },
        { key: 'currentApprover', label: 'ONAYCI' }
      ],
      subList: isSuperAdmin ? stats?.pendingApprovalsByCompany?.map((c: any) => ({
        label: c.name,
        value: c.count
      })) : undefined
    },
    {
      id: 'on_leave',
      title: 'Bugün İzinliler',
      value: stats?.onLeaveToday || 0,
      subtitle: 'Aktif İzinli',
      icon: <Calendar className="w-5 h-5" />,
      colorClass: 'bg-emerald-500',
      detailType: 'table' as const,
      data: stats?.onLeaveDetails || [],
      columns: [
        { key: 'employeeName', label: 'PERSONEL' },
        { key: 'company', label: 'ŞİRKET' },
        { key: 'leaveType', label: 'TÜR' },
        { key: 'endDate', label: 'DÖNÜŞ TARİHİ', render: (val: any) => val ? new Date(val).toLocaleDateString("tr-TR") : "-" }
      ]
    },
    {
      id: 'balance',
      title: isSuperAdmin ? 'İzin Bakiyeleri' : 'İzin Bakiyem',
      value: isSuperAdmin ? (stats?.balanceDetails?.[0]?.remaining !== undefined ? `${stats.balanceDetails[0].remaining} GÜN` : '0') : (stats?.myRemaining || 0),
      subtitle: isSuperAdmin ? 'Sistemdeki En Yüksek Bakiye' : 'Kalan Gün',
      icon: <FileText className="w-5 h-5" />,
      colorClass: 'bg-indigo-600',
      detailType: 'table' as const,
      data: stats?.balanceDetails || [],
      columns: [
        { key: 'employeeName', label: 'PERSONEL' },
        { key: 'company', label: 'ŞİRKET' },
        { key: 'remaining', label: 'KALAN GÜN' },
        { key: 'total', label: 'TOPLAM HAK' }
      ]
    },
    ...(isSuperAdmin ? [{
      id: 'quick_report',
      title: 'Hızlı Rapor',
      value: 'ANALİZ',
      subtitle: 'Anlık Sorgulama',
      icon: <Zap className="w-5 h-5" />,
      colorClass: 'bg-purple-600',
      customContent: (
        <div className="space-y-2 mt-2">
           <TenantSelector
            variant="dark"
            tenants={tenants}
            selectedTenantId={quickReportParams.tenantId || null}
            onSelect={(id) => {
              const tenantId = id || '';
              const newParams = { ...quickReportParams, tenantId };
              setQuickReportParams(newParams);
              if (newParams.type) handleQuickReport(tenantId, newParams.type);
            }}
            showAllOption={false}
            placeholder="ŞİRKET SEÇ"
            fullWidth
          />
           <select 
            value={quickReportParams.type}
            onChange={(e) => {
              const newParams = { ...quickReportParams, type: e.target.value };
              setQuickReportParams(newParams);
              if (quickReportParams.tenantId) handleQuickReport(quickReportParams.tenantId, e.target.value);
            }}
            className="w-full bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-[9px] font-black uppercase italic text-white outline-none appearance-none cursor-pointer shadow-sm"
           >
              <option value="" className="bg-slate-900">RAPOR TÜRÜ</option>
              <option value="balance" className="bg-slate-900">BAKİYE ÖZETİ</option>
              <option value="today" className="bg-slate-900">BUGÜN İZİNLİLER</option>
              <option value="next10" className="bg-slate-900">GELECEK 10 GÜN</option>
              <option value="thisMonth" className="bg-slate-900">BU AYIN ÖZETİ</option>
              <option value="next3Months" className="bg-slate-900">GELECEK 3 AY</option>
           </select>
        </div>
      )
    }] : [])
  ], [stats, isSuperAdmin, isCompanyAdmin, quickReportParams, tenants]);

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] border border-slate-100 dark:border-white/5 shadow-sm">
        <div>
          <h1 className="text-3xl font-black italic tracking-tighter text-slate-900 dark:text-white leading-tight">
            İZİN YÖNETİMİ
          </h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest italic mt-1">
            İşe Giriş ve İşten Çıkış Süreçlerini Profesyonelce Yönetin
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {isSuperAdmin && (
            <TenantSelector
              variant="dark"
              tenants={tenants}
              selectedTenantId={selectedTenantId || null}
              onSelect={(id) => setSelectedTenantId(id ?? "")}
            />
          )}
          <button
          onClick={() => openDrawer("Yeni İzin Talebi", "new_request")}
          className="group flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black italic text-xs transition-all hover:scale-105 active:scale-95 shadow-xl shadow-indigo-500/20 whitespace-nowrap"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-300" />
          YENİ İZİN TALEBİ
        </button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <DashboardStats
        stats={dashboardStats}
        isSuperAdmin={isSuperAdmin}
      />

      {/* Main Content Tabs */}
      <div className="bg-white dark:bg-slate-900/50 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden min-h-[600px] flex flex-col mt-4">
        <div className="flex border-b border-slate-200 dark:border-white/5 gap-8 overflow-x-auto no-scrollbar px-8 py-4 items-center">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={clsx(
                "pb-3 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative italic flex items-center gap-2 shrink-0",
                activeTab === tab.id ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <tab.icon className={clsx("w-3.5 h-3.5", activeTab === tab.id ? "text-indigo-500" : "text-slate-400")} />
              {tab.name}
              {activeTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 rounded-t-full"></div>}
            </button>
          ))}

          <div className="flex-1" />

          {(isSuperAdmin || isCompanyAdmin) && (
            <Link
              href="/panel/leave/reports"
              className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-indigo-500 transition-colors italic mb-3"
            >
              TÜM RAPORLAR
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <div className="flex-1 px-8 pt-4 pb-8">
          {activeTab === "requests" && <RequestsView tenantId={selectedTenantId} onOpenDetail={(id) => openDrawer("İzin Detayı", "request_detail", { id })} onNew={() => openDrawer("Yeni İzin Talebi", "new_request")} />}
          {activeTab === "personnel" && <PersonnelBalancesView tenantId={selectedTenantId} isManager={isSuperAdmin || isCompanyAdmin} />}
          {activeTab === "signed_forms" && <SignedFormTrackingView tenantId={selectedTenantId} onOpenDetail={(id) => openDrawer("İzin Detayı", "request_detail", { id })} />}
          {activeTab === "types" && <LeaveTypesView tenantId={selectedTenantId} types={leaveTypes} onAdd={(type: any) => openDrawer(type ? "İzin Türü Düzenle" : "Yeni İzin Türü", "create_type", type)} onRefresh={fetchData} />}
          {activeTab === "settings" && <CompanySettingsView tenantId={selectedTenantId} settings={mailSettings} onEditMail={(type: any) => openDrawer(`${type.name} Düzenle`, "edit_mail", type)} />}
        </div>
      </div>

      {/* Slide Drawer for Detailed Forms */}
      <SlideDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={drawerContent?.title || ""}
      >
        {drawerContent?.type === "create_type" && <CreateLeaveTypeForm initialData={drawerContent.data} onRefresh={fetchData} onClose={() => setIsDrawerOpen(false)} />}
        {drawerContent?.type === "edit_mail" && <EditMailTemplateForm data={drawerContent.data} onClose={() => setIsDrawerOpen(false)} />}
        {drawerContent?.type === "request_detail" && <LeaveRequestDetail requestId={drawerContent.data?.id} onRefresh={fetchData} onClose={() => setIsDrawerOpen(false)} onPreviewDoc={(url: string) => setSelectedDoc(url)} />}
        {drawerContent?.type === "new_request" && <NewLeaveRequestForm types={leaveTypes} onClose={() => setIsDrawerOpen(false)} onRefresh={fetchData} />}
      </SlideDrawer>

      {/* Quick Report Result Modal */}
      {reportResult !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-white/5 overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-8 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/5">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Zap className="w-4 h-4 text-purple-500" />
                  <p className="text-[9px] font-black uppercase tracking-widest text-purple-500 italic">Anlık Sorgu Sonucu</p>
                </div>
                <h3 className="text-xl font-black italic tracking-tighter text-slate-900 dark:text-white uppercase leading-none">
                  {tenants.find(t => t.id === quickReportParams.tenantId)?.name || "ŞİRKET ANALİZİ"}
                </h3>
              </div>
              <button
                onClick={() => { setReportResult(null); setQuickReportParams({ tenantId: '', type: '' }); }}
                className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-slate-100 dark:border-white/5 hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-90"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
              {reportLoading ? (
                <div className="py-12 flex flex-col items-center justify-center space-y-4">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                  <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 italic">Analiz Ediliyor...</p>
                </div>
              ) : reportResult.length === 0 ? (
                <div className="py-12 text-center">
                  <Search className="w-12 h-12 text-slate-100 mx-auto mb-4" />
                  <p className="text-xs font-bold text-slate-400 italic uppercase">Kayıt bulunamadı.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {reportResult.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 group hover:border-indigo-500/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm">
                          <User className="w-5 h-5 text-slate-400" />
                        </div>
                        <p className="text-xs font-black italic uppercase tracking-tight text-slate-900 dark:text-white">{item.label}</p>
                      </div>
                      <span className="text-[10px] font-black px-3 py-1 bg-indigo-500/10 text-indigo-500 rounded-lg italic tracking-wider">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-8 bg-slate-50/50 dark:bg-white/5 border-t border-slate-100 dark:border-white/5 text-center">
              <p className="text-[9px] font-bold text-slate-400 uppercase italic tracking-widest">Detaylı analiz için tam rapor sayfasını ziyaret edin.</p>
            </div>
          </div>
        </div>
      )}

      {/* Document View Modal */}
      {selectedDoc && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/95 backdrop-blur-xl">
          <div className="relative w-[90vw] h-[90vh] bg-white rounded-[3rem] overflow-hidden flex flex-col">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-black uppercase italic text-slate-900">Belge Önizleme</h3>
              <button onClick={() => setSelectedDoc(null)} className="p-3 bg-slate-200 hover:bg-rose-500 hover:text-white rounded-2xl transition-all"><XCircle className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 bg-slate-100 flex items-center justify-center p-12">
              <div className="w-full h-full bg-slate-200 rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                <iframe src={selectedDoc} className="w-full h-full border-0" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

