"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  ClipboardCheck, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Users, 
  ArrowRight,
  Loader2,
  Calendar,
  LayoutTemplate,
  ShieldCheck,
  PlayCircle,
  XCircle,
  Settings
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import StartWorkflowModal from "./StartWorkflowModal";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export const dynamic = "force-dynamic";

interface Stats {
  pendingCount: number;
  completedCount: number;
  delayedCount: number;
  activeWorkflows: number;
  turnoverRate: number;
  hiresLastMonth: number;
  exitsLastMonth: number;
  promotionsLastMonth: number;
}

interface WorkflowInstance {
  id: string;
  status: string;
  createdAt: string;
  employee: {
    firstName: string;
    lastName: string;
    department: string;
  };
  workflowTemplate: {
    name: string;
    type: string;
  };
}

export default function WorkflowsDashboard() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats>({ pendingCount: 0, completedCount: 0, delayedCount: 0, activeWorkflows: 0, turnoverRate: 0, hiresLastMonth: 0, exitsLastMonth: 0, promotionsLastMonth: 0 });
  const [activeWorkflows, setActiveWorkflows] = useState<WorkflowInstance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showStartModal, setShowStartModal] = useState(false);
  const [manageWorkflowId, setManageWorkflowId] = useState<string | null>(null);
  const [workflowDetails, setWorkflowDetails] = useState<any>(null);
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const router = useRouter();
  const [selectedOption, setSelectedOption] = useState("/panel/movements/templates");
  const [showSystemHealth, setShowSystemHealth] = useState(false);

  const isEmployee = (session?.user as any)?.role === "EMPLOYEE";
  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes((session?.user as any)?.role ?? "");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (manageWorkflowId) {
      fetchWorkflowDetails(manageWorkflowId);
    } else {
      setWorkflowDetails(null);
    }
  }, [manageWorkflowId]);

  const fetchWorkflowDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/movements/instances/${id}`);
      if (res.ok) {
        const data = await res.json();
        setWorkflowDetails(data.workflow);
        setAvailableUsers(data.availableUsers);
      }
    } catch (e) {
      toast.error("Detaylar alınamadı.");
    }
  };

  const handleDelegate = async (stepId: string, newUserId: string) => {
    if (!newUserId) return;
    try {
      const res = await fetch(`/api/movements/steps/${stepId}/delegate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newUserId })
      });
      if (res.ok) {
        toast.success("Görev başarıyla devredildi!");
        fetchWorkflowDetails(manageWorkflowId!); // Refresh details
      } else {
        toast.error("Devir işlemi başarısız.");
      }
    } catch (e) {
      toast.error("Bağlantı hatası");
    }
  };

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [dashRes, statsRes] = await Promise.all([
        fetch("/api/movements/dashboard"),
        fetch("/api/movements/stats")
      ]);
      
      if (dashRes.ok) {
        const data = await dashRes.json();
        if (data.activeWorkflows) setActiveWorkflows(data.activeWorkflows);
      }

      if (statsRes.ok) {
        const data = await statsRes.json();
        if (data.stats) {
          setStats(prev => ({ ...prev, ...data.stats }));
        }
      }
    } catch (e) {
      console.error("Dashboard error:", e);
    }
    setIsLoading(false);
  };

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="PERSONEL HAREKETLERİ MODÜLÜ"
          subtitle="İşe giriş ve işten çıkış süreçlerini profesyonelce yönetin. Tüm adımları tek bir panelden takip edin."
          icon={<ClipboardCheck className="w-6 h-6 text-indigo-500" />}
          onSearch={(q: string) => console.log("Search workflows:", q)}
          searchPlaceholder="Süreç veya personel ara..."
          leftBottomContent={
            isAdmin && (
              <button 
                onClick={() => setShowStartModal(true)}
                className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-black uppercase italic shadow-2xl shadow-indigo-600/30 transition-all flex items-center gap-3 group border border-indigo-400/20"
              >
                <PlayCircle className="w-5 h-5 group-hover:rotate-90 transition-transform" />
                <span>Yeni Süreç Başlat</span>
              </button>
            )
          }
          rightContent={
            isAdmin && (
              <div className="flex items-center gap-3">
                <Link 
                  href="/panel/movements/templates" 
                  className="px-5 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2"
                >
                  <LayoutTemplate className="w-4 h-4" />
                  Şablonlar
                </Link>
              </div>
            )
          }
        />
      </div>

      <div id="module-stats" className="-mt-10" />
      <DashboardStats 
        key="dashboard-stats-workflows"
        isSuperAdmin={isAdmin}
        stats={[
          {
            id: 'active_wf',
            title: 'Aktif Süreçler',
            value: stats.activeWorkflows,
            subtitle: 'Canlı Takip',
            icon: <Users className="w-5 h-5" />,
            colorClass: 'bg-blue-600',
            detailType: 'table'
          },
          {
            id: 'turnover',
            title: 'Turnover Oranı',
            value: `%${stats.turnoverRate}`,
            subtitle: 'Son 30 Gün',
            icon: <AlertTriangle className="w-5 h-5" />,
            colorClass: 'bg-rose-600',
            detailType: 'table'
          },
          {
            id: 'promotions',
            title: 'Terfi Oranı',
            value: stats.promotionsLastMonth,
            subtitle: 'Başarı Endeksi',
            icon: <ShieldCheck className="w-5 h-5" />,
            colorClass: 'bg-emerald-600',
            detailType: 'table'
          },
          {
            id: 'hires',
            title: 'Yeni Girişler',
            value: stats.hiresLastMonth,
            subtitle: 'Büyüme Hızı',
            icon: <PlayCircle className="w-5 h-5" />,
            colorClass: 'bg-indigo-600',
            detailType: 'table'
          }
        ]}
      />

      {showStartModal && (
        <StartWorkflowModal 
          onClose={() => setShowStartModal(false)} 
          onSuccess={() => { setShowStartModal(false); fetchDashboardData(); }}
        />
      )}

      {/* Yönetim Modalı */}
      {manageWorkflowId && workflowDetails && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-3xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-slate-900">Süreç Yönetimi</h2>
                <p className="text-xs text-slate-500 font-medium tracking-tight">
                  {workflowDetails.employee.firstName} {workflowDetails.employee.lastName} - {workflowDetails.workflowTemplate.name}
                </p>
              </div>
              <button onClick={() => setManageWorkflowId(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <XCircle className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="p-8 flex-1 overflow-y-auto space-y-6">
              <h3 className="font-bold text-slate-800 border-b pb-2">Görevler ve Devir İşlemleri (Delegation)</h3>
              <div className="space-y-4">
                {workflowDetails.stepInstances.map((step: any, idx: number) => {
                  const currentAssignee = step.assignees[0]?.user;
                  const isClosed = ["COMPLETED", "NOT_COMPLETED", "REJECTED"].includes(step.status);
                  
                  return (
                    <div key={step.id} className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{idx + 1}. {step.stepTemplate.questionText}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          Durum: <span className="font-bold text-indigo-500">{step.status}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {isClosed ? (
                          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">İşlem Kapalı</span>
                        ) : (
                          <select 
                            className="text-sm bg-white border border-slate-200 rounded-lg px-3 py-1.5 font-medium outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                            value={currentAssignee?.id || ""}
                            onChange={(e) => handleDelegate(step.id, e.target.value)}
                          >
                            <option value="" disabled>Sorumlu Seç</option>
                            {availableUsers.map(u => (
                              <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      
      <div className="grid grid-cols-1 gap-8">
        {/* Active Workflows List */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2 relative z-10">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              Devam Eden Süreçler
              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] rounded-md font-bold">CANLI</span>
            </h3>

            <div className="relative">
              <select
                value={selectedOption}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedOption(value);
                  if (value === "system-health") {
                    setShowSystemHealth(true);
                  } else {
                    setShowSystemHealth(false);
                    if (value) router.push(value);
                  }
                }}
                className="appearance-none bg-white border border-slate-200 text-slate-700 rounded-xl pl-4 pr-10 py-2.5 text-sm font-bold shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 cursor-pointer transition-all hover:bg-slate-50"
              >
                {isAdmin && (
                  <>
                    <option value="/panel/movements/templates">Soru Kütüphanesi</option>
                    <option value="/panel/movements/permissions">Süreç Yetkilileri</option>
                    <option value="/panel/movements/settings">E-posta Ayarları</option>
                    <option value="/panel/movements/emails">E-posta Simülasyonu</option>
                    <option value="/panel/movements/reports">Süreç Raporları</option>
                    <option value="/panel/movements/audit">Audit Log & Denetim</option>
                  </>
                )}
                <option value="/panel/profile">Profilim</option>
                <option value="/panel/help">Yardım Merkezi</option>
                <option value="system-health">Sistem Sağlığı</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
              </div>

              {showSystemHealth && (
                <div className="absolute top-full right-0 mt-3 w-80 bg-white border border-slate-100 rounded-3xl p-6 shadow-2xl z-20 origin-top-right animate-in fade-in zoom-in-95 duration-200">
                  <h3 className="text-base font-bold text-slate-900 mb-5 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    Sistem Sağlığı
                  </h3>
                  <div className="space-y-4">
                    {[
                      { label: "E-posta Kuyruğu", status: "Aktif", color: "text-emerald-500" },
                      { label: "Hatırlatıcılar", status: "Aktif", color: "text-emerald-500" },
                      { label: "Günlük Gönderim", status: "42 / 50", color: "text-slate-900" },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between text-sm border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                        <span className="text-slate-500 font-medium">{item.label}</span>
                        <span className={`font-bold ${item.color} bg-slate-50 px-2.5 py-1 rounded-md`}>{item.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-20 flex flex-col items-center justify-center">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
              <p className="text-slate-400 font-medium uppercase tracking-widest text-xs">Yükleniyor...</p>
            </div>
          ) : activeWorkflows.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center">
              <p className="text-slate-400 font-medium italic">Aktif bir süreç bulunmuyor.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {activeWorkflows.map(wf => (
                <div key={wf.id} className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md transition-all group cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold ${
                        wf.workflowTemplate.type === 'ONBOARDING' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {wf.employee.firstName[0]}
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">{wf.employee.firstName} {wf.employee.lastName}</h4>
                        <p className="text-[11px] text-slate-500 font-medium flex items-center gap-2 uppercase tracking-wide">
                          <span className={
                            wf.workflowTemplate.type === 'ONBOARDING' ? 'text-emerald-600' : 
                            wf.workflowTemplate.type === 'OFFBOARDING' ? 'text-rose-600' : 'text-blue-600'
                          }>
                             {wf.workflowTemplate.type === 'ONBOARDING' ? 'İşe Giriş' : 
                              wf.workflowTemplate.type === 'OFFBOARDING' ? 'İşten Çıkış' : 'Şirket İçi Hareket'}
                          </span>
                          <span className="w-1 h-1 bg-slate-200 rounded-full" />
                          {wf.employee.department}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right hidden sm:block">
                         <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">DURUM</p>
                         <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            wf.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : 
                            wf.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' : 
                            'bg-slate-100 text-slate-600'
                          }`}>
                            {wf.status === 'PENDING' ? 'Bekliyor' : wf.status === 'IN_PROGRESS' ? 'Devam Ediyor' : wf.status}
                          </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {isAdmin && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setManageWorkflowId(wf.id);
                            }}
                            className="p-2 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition-colors group/btn"
                            title="Süreci Yönet / Görev Devret"
                          >
                            <Settings className="w-5 h-5" />
                          </button>
                        )}
                        {isAdmin && (
                          <button 
                            onClick={async (e) => {
                              e.stopPropagation();
                              const reason = window.prompt("Süreci iptal etmek istiyorsunuz. Lütfen iptal nedenini giriniz:");
                            if (reason !== null) {
                              if (!reason.trim()) {
                                toast.error("İptal nedeni zorunludur!");
                                return;
                              }
                              try {
                                const res = await fetch(`/api/movements/instances/${wf.id}/cancel`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'CANCELLED', cancelReason: reason })
                                });
                                const data = await res.json();
                                if (res.ok) {
                                  toast.success("Süreç iptal edildi");
                                  fetchDashboardData();
                                } else {
                                  toast.error(data.error || "İşlem başarısız");
                                }
                              } catch {
                                toast.error("Bağlantı hatası");
                              }
                            }
                          }}
                          className="p-2 hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-lg transition-colors group/btn"
                          title="Süreci İptal Et"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      )}
                      </div>

                      <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
