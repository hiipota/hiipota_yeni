"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { 
  Brain, Plus, ClipboardCheck, Activity, Users, Settings, 
  Loader2, Settings2, ShieldCheck, Mail, AlertCircle, History, BookOpen,
  CheckCircle, Clock, CheckCircle2, ChevronRight, MessageSquare, AlertTriangle
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";
import TenantSelector from "@/components/TenantSelector";
import CreatePeriodModal from "./components/CreatePeriodModal";
import FillNeedsModal from "./components/FillNeedsModal";
import ManagerReviewModal from "./components/ManagerReviewModal";
import TrainingsManagement from "./components/TrainingsManagement";
import ReportsTab from "./components/ReportsTab";
import AuditLogsTab from "./components/AuditLogsTab";
import MailSettingsModal from "./components/MailSettingsModal";

export default function TrainingNeedsPage() {
  const { data: session, status: authStatus } = useSession();
  const searchParams = useSearchParams();

  // Tenant / Filtreleme State'leri
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [periods, setPeriods] = useState<any[]>([]);
  const [activePeriod, setActivePeriod] = useState<any | null>(null);
  
  // Modals / Tabs State'leri
  const [showCreatePeriod, setShowCreatePeriod] = useState(false);
  const [showFillNeeds, setShowFillNeeds] = useState(false);
  const [selectedResponseForReview, setSelectedResponseForReview] = useState<any | null>(null);
  const [showTrainingsMgmt, setShowTrainingsMgmt] = useState(false);
  const [showMailSettings, setShowMailSettings] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "reports" | "audit">("dashboard");
  const [personnelMode, setPersonnelMode] = useState(false);
  const [isModuleAuthorized, setIsModuleAuthorized] = useState(false);

  // Personel State'leri
  const [myResponse, setMyResponse] = useState<any | null>(null);
  
  // Yönetici State'leri
  const [subordinateResponses, setSubordinateResponses] = useState<any[]>([]);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isHRAdmin = session?.user?.role === "HR_ADMIN";
  const isAdmin = isSuperAdmin || isCompanyAdmin || isHRAdmin;

  const activeTenantId = (isSuperAdmin ? (selectedTenantId || session?.user?.tenantId) : session?.user?.tenantId) || null;

  // Modül yetkilisi kontrolü
  useEffect(() => {
    if (session?.user && activeTenantId) {
      fetch(`/api/admin/module-managers?tenantId=${activeTenantId}`)
        .then(res => res.ok ? res.json() : { moduleManagers: {} })
        .then(data => {
          const managers = data.moduleManagers || {};
          const isAuth = isSuperAdmin || isCompanyAdmin || 
                         (managers["training-needs"] && managers["training-needs"].includes(session.user.employeeId));
          setIsModuleAuthorized(!!isAuth);
        })
        .catch(() => setIsModuleAuthorized(false));
    }
  }, [session, activeTenantId]);

  const fetchPeriods = async () => {
    if (!activeTenantId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/training-needs/periods?tenantId=${activeTenantId}`);
      if (res.ok) {
        const data = await res.json();
        setPeriods(data);
        const active = data.find((p: any) => p.status === "ACTIVE");
        setActivePeriod(active || data[0] || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTenantId) {
      fetchPeriods();
    }
  }, [activeTenantId]);

  // Aktif Dönem değiştikçe diğer verileri çek
  useEffect(() => {
    if (activePeriod) {
      fetchPersonalResponse();
      fetchSubordinateResponses();
    } else {
      setMyResponse(null);
      setSubordinateResponses([]);
    }
  }, [activePeriod]);

  const fetchPersonalResponse = async () => {
    if (!activePeriod) return;
    try {
      const res = await fetch(`/api/training-needs/responses?periodId=${activePeriod.id}`);
      if (res.ok) {
        const data = await res.json();
        setMyResponse(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSubordinateResponses = async () => {
    if (!activePeriod) return;
    try {
      const res = await fetch(`/api/training-needs/approvals?periodId=${activePeriod.id}`);
      if (res.ok) {
        const data = await res.json();
        setSubordinateResponses(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // İstatistikleri hesapla
  const stats = useMemo(() => {
    const total = subordinateResponses.length;
    const pending = subordinateResponses.filter(r => r.status === "EMPLOYEE_COMPLETED").length;
    const completed = subordinateResponses.filter(r => r.status === "COMPLETED").length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    return [
      { id: "total", title: "Ekip Katılımı", value: total, icon: <Users className="w-5 h-5" />, colorClass: "bg-indigo-600" },
      { id: "pending", title: "Onay Bekleyen", value: pending, icon: <Clock className="w-5 h-5" />, colorClass: "bg-amber-500" },
      { id: "completed", title: "Tamamlanan", value: completed, icon: <CheckCircle className="w-5 h-5" />, colorClass: "bg-emerald-600" },
      { id: "rate", title: "Ekip Onay Oranı", value: `%${rate}`, icon: <Activity className="w-5 h-5" />, colorClass: "bg-blue-600", perfValue: rate }
    ];
  }, [subordinateResponses]);

  const changePeriodStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/training-needs/periods", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus })
      });
      if (res.ok) {
        fetchPeriods();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Banner */}
      <ModuleBanner 
        title="EĞİTİM İHTİYAÇ ANALİZİ"
        subtitle="Çalışan gelişim alanlarını belirleyin, bütçe ve planlama verilerini yönetin."
        icon={<Brain className="w-6 h-6 text-indigo-500" />}
        rightContent={
          <div className="flex items-center gap-3">
            {isAdmin && (
              <button 
                onClick={() => setPersonnelMode(!personnelMode)} 
                className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase transition-all shadow-sm ${personnelMode ? 'bg-amber-500 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-300'}`}
              >
                {personnelMode ? "Yönetici Görünümü" : "Personel Görünümü"}
              </button>
            )}
            {isSuperAdmin && <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />}
            {isModuleAuthorized && !personnelMode && (
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowTrainingsMgmt(true)}
                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
                >
                  <Settings2 className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-black text-slate-600 uppercase italic">Eğitim Tanımları</span>
                </button>
                <button 
                  onClick={() => setShowMailSettings(true)}
                  className="h-12 px-6 bg-white border border-slate-200 rounded-2xl flex items-center gap-3 hover:border-indigo-600 transition-all shadow-sm"
                >
                  <Mail className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-black text-slate-600 uppercase italic">Mail Ayarları</span>
                </button>
                <button 
                  onClick={() => setShowCreatePeriod(true)}
                  className="h-12 px-6 bg-indigo-600 text-white rounded-2xl flex items-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
                >
                  <Plus className="w-5 h-5" />
                  <span className="text-xs font-black uppercase italic">Yeni Süreç Başlat</span>
                </button>
              </div>
            )}
          </div>
        }
      />

      {/* Tabs */}
      {isModuleAuthorized && !personnelMode && (
        <div className="flex items-center gap-2 border-b border-slate-100 pb-px">
          <button 
            onClick={() => setActiveTab("dashboard")} 
            className={`px-6 py-3 font-bold text-xs uppercase italic tracking-wider border-b-2 transition-all ${activeTab === 'dashboard' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            Genel Durum
          </button>
          <button 
            onClick={() => setActiveTab("reports")} 
            className={`px-6 py-3 font-bold text-xs uppercase italic tracking-wider border-b-2 transition-all ${activeTab === 'reports' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            Raporlar & Analiz
          </button>
          <button 
            onClick={() => setActiveTab("audit")} 
            className={`px-6 py-3 font-bold text-xs uppercase italic tracking-wider border-b-2 transition-all ${activeTab === 'audit' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            İşlem Geçmişi (Audit)
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-indigo-600 animate-spin" /></div>
      ) : activeTab === "reports" && isModuleAuthorized && !personnelMode ? (
        <ReportsTab activePeriod={activePeriod} periods={periods} onSelectPeriod={setActivePeriod} tenantId={activeTenantId} />
      ) : activeTab === "audit" && isModuleAuthorized && !personnelMode ? (
        <AuditLogsTab />
      ) : (
        <div className="space-y-6">
          {/* Aktif Süreç Seçimi (Yöneticiler / Modül Yetkilileri için) */}
          {isModuleAuthorized && !personnelMode && periods.length > 0 && (
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-slate-400 uppercase italic">Aktif Analiz Dönemi:</span>
                <select 
                  value={activePeriod?.id || ""} 
                  onChange={(e) => setActivePeriod(periods.find(p => p.id === e.target.value))}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                >
                  {periods.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.status === 'ACTIVE' ? 'Aktif' : p.status === 'DRAFT' ? 'Taslak' : 'Tamamlandı'})</option>
                  ))}
                </select>
              </div>
              
              {activePeriod && (
                <div className="flex items-center gap-2">
                  {activePeriod.status === "DRAFT" && (
                    <button 
                      onClick={() => changePeriodStatus(activePeriod.id, "ACTIVE")}
                      className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                    >
                      Süreci Yayına Al (Aktif Yap)
                    </button>
                  )}
                  {activePeriod.status === "ACTIVE" && (
                    <button 
                      onClick={() => changePeriodStatus(activePeriod.id, "COMPLETED")}
                      className="px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
                    >
                      Süreci Kapat (Tamamla)
                    </button>
                  )}
                  {activePeriod.status !== "ARCHIVED" && activePeriod.status !== "DRAFT" && (
                    <button 
                      onClick={() => changePeriodStatus(activePeriod.id, "ARCHIVED")}
                      className="px-5 py-2.5 bg-slate-600 text-white rounded-xl text-xs font-bold hover:bg-slate-700 transition-all"
                    >
                      Süreci Arşivle
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Personel Modu */}
          {(personnelMode || !isModuleAuthorized) ? (
            <div className="space-y-6">
              {activePeriod && activePeriod.status === "ACTIVE" ? (
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-[2.5rem] p-8 md:p-10 shadow-xl relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full -translate-y-24 translate-x-24 blur-3xl pointer-events-none"></div>
                  <div className="relative z-10 max-w-3xl space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-full text-[10px] font-black uppercase tracking-wider">
                      <Clock className="w-3.5 h-3.5" />
                      Son Katılım: {new Date(activePeriod.endDate).toLocaleDateString("tr-TR")}
                    </div>
                    <h2 className="text-3xl font-black italic tracking-tighter uppercase">{activePeriod.name}</h2>
                    <p className="text-white/80 text-sm leading-relaxed">{activePeriod.managerDescription}</p>
                    
                    <div className="pt-4">
                      {myResponse && myResponse.status !== "DRAFT" ? (
                        <div className="inline-flex items-center gap-3 bg-white/20 backdrop-blur-md px-6 py-3 rounded-2xl">
                          <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                          <span className="text-xs font-bold">Eğitim ihtiyaçlarınızı gönderdiniz. Formunuz amir onayında kilitlenmiştir.</span>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setShowFillNeeds(true)}
                          className="px-8 py-4 bg-white text-indigo-600 rounded-2xl text-xs font-black uppercase italic tracking-wider hover:bg-slate-50 transition-all shadow-xl hover:scale-105"
                        >
                          Eğitim Taleplerimi Gir
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-white p-12 rounded-[3rem] border border-slate-100 shadow-sm text-center max-w-xl mx-auto space-y-4">
                  <Brain className="w-16 h-16 text-slate-300 mx-auto" />
                  <h3 className="text-lg font-bold text-slate-800">Aktif Analiz Dönemi Bulunmuyor</h3>
                  <p className="text-slate-400 text-xs">Şu an yayında olan aktif bir eğitim ihtiyaç analizi süreci bulunmamaktadır. Yeni bir süreç başladığında bilgilendirileceksiniz.</p>
                </div>
              )}

              {/* Personel Kendi Seçimleri Geçmişi / Özeti */}
              {myResponse && (
                <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    Seçtiğiniz Eğitimler
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {myResponse.selections.map((sel: any) => (
                      <div key={sel.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 relative">
                        <div className="absolute right-4 top-4">
                          {sel.isApprovedByManager === true && (
                            <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-bold">Onaylandı</span>
                          )}
                          {sel.isApprovedByManager === false && (
                            <span className="px-2.5 py-1 bg-rose-50 text-rose-600 rounded-lg text-[9px] font-bold">Değiştirildi</span>
                          )}
                          {sel.isApprovedByManager === null && (
                            <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg text-[9px] font-bold">Bekliyor</span>
                          )}
                        </div>
                        <span className="text-[9px] font-black uppercase text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-md inline-block">
                          {sel.trainingItem.level}
                        </span>
                        <h4 className="text-xs font-bold text-slate-800 pr-16">{sel.trainingItem.name}</h4>
                        <p className="text-slate-500 text-[11px] italic">Gerekçeniz: "{sel.reason}"</p>
                        
                        {sel.isApprovedByManager === false && (
                          <div className="mt-3 p-3 bg-amber-50/50 rounded-xl border border-amber-100 space-y-1">
                            <span className="text-[9px] font-bold text-amber-800 block">Amir Görüşü:</span>
                            <span className="text-[10px] text-slate-600 block">Önerilen Alternatif: <strong className="text-slate-800">{sel.managerAlternativeTraining?.name || 'Mevcut Değil'}</strong></span>
                            <span className="text-[10px] text-slate-500 block italic">Neden: "{sel.managerReasonDropdown} - {sel.managerFreeText}"</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {myResponse.additionalRequest && (
                    <div className="p-4 bg-indigo-50/30 rounded-2xl border border-indigo-50 text-xs">
                      <strong className="text-indigo-900 block mb-1">Ek Eğitim Talebiniz:</strong>
                      <p className="text-slate-600 italic">"{myResponse.additionalRequest}"</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            // Yönetici / Admin Modu - İstatistikler & Onay Listesi
            <div className="space-y-6">
              {activePeriod && <DashboardStats isSuperAdmin={isAdmin} stats={stats} />}

              {/* Onay Bekleyen Personeller Listesi */}
              <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-indigo-500" />
                  Ekibinizin Eğitim Talepleri ({subordinateResponses.length})
                </h3>

                {subordinateResponses.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs">
                    Bu döneme ait onay bekleyen herhangi bir personel talebi bulunmamaktadır.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                          <th className="pb-3 font-medium">Personel</th>
                          <th className="pb-3 font-medium">Departman / Ünvan</th>
                          <th className="pb-3 font-medium">Seçilen Eğitim Sayısı</th>
                          <th className="pb-3 font-medium">Gönderim Tarihi</th>
                          <th className="pb-3 font-medium">Durum</th>
                          <th className="pb-3 font-medium text-right">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50 text-slate-600 text-xs">
                        {subordinateResponses.map((resp) => (
                          <tr key={resp.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-4 font-bold text-slate-800">
                              {resp.employee.firstName} {resp.employee.lastName}
                            </td>
                            <td className="py-4 text-slate-500">
                              {resp.employee.department || "Diğer"} / {resp.employee.title || "Personel"}
                            </td>
                            <td className="py-4 font-bold">{resp.selections.length} Eğitim</td>
                            <td className="py-4 text-slate-400">
                              {new Date(resp.updatedAt).toLocaleDateString()}
                            </td>
                            <td className="py-4">
                              {resp.status === "EMPLOYEE_COMPLETED" ? (
                                <span className="px-2.5 py-1 bg-amber-50 text-amber-600 rounded-lg text-[9px] font-black uppercase">Onay Bekliyor</span>
                              ) : (
                                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase">Tamamlandı</span>
                              )}
                            </td>
                            <td className="py-4 text-right">
                              <button 
                                onClick={() => setSelectedResponseForReview(resp)}
                                className="px-4 py-2 border border-slate-200 rounded-xl hover:border-indigo-600 text-slate-600 hover:text-indigo-600 font-bold transition-all"
                              >
                                {resp.status === "EMPLOYEE_COMPLETED" ? "Değerlendir" : "Detayları Gör"}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showCreatePeriod && (
        <CreatePeriodModal 
          tenantId={activeTenantId} 
          onClose={() => setShowCreatePeriod(false)} 
          onSuccess={() => { setShowCreatePeriod(false); fetchPeriods(); }} 
        />
      )}

      {showFillNeeds && activePeriod && (
        <FillNeedsModal 
          period={activePeriod} 
          onClose={() => setShowFillNeeds(false)} 
          onSuccess={() => { setShowFillNeeds(false); fetchPersonalResponse(); }} 
        />
      )}

      {selectedResponseForReview && (
        <ManagerReviewModal 
          response={selectedResponseForReview} 
          onClose={() => setSelectedResponseForReview(null)} 
          onSuccess={() => { setSelectedResponseForReview(null); fetchSubordinateResponses(); }} 
        />
      )}

      {showTrainingsMgmt && (
        <TrainingsManagement 
          onClose={() => setShowTrainingsMgmt(false)} 
        />
      )}

      {showMailSettings && (
        <MailSettingsModal 
          onClose={() => setShowMailSettings(false)} 
          tenantId={activeTenantId}
          isSuperAdmin={isSuperAdmin}
        />
      )}
    </div>
  );
}



