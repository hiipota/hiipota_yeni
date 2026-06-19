"use client";

import { useState, useEffect } from "react";
import { 
  Users, Search, Filter, 
  Mail, Clock, CheckCircle2, 
  Loader2, MoreHorizontal,
  FileText, Download, Eye, 
  ChevronRight, Sparkles,
  Info, XCircle, Calendar,
  ListChecks, ArrowRight, ShieldCheck
} from "lucide-react";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function OnboardingTrackingPage() {
  const { data: session } = useSession();
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEmp, setSelectedEmp] = useState<any>(null);

  const isEmployee = session?.user?.role === "EMPLOYEE";

  useEffect(() => {
    fetchTracking();
  }, []);

  const fetchTracking = async () => {
    try {
      const res = await fetch("/api/onboarding/tracking");
      const data = await res.json();
      if (Array.isArray(data)) {
        setEmployees(data);
      } else {
        setEmployees([]);
        if (data.error) toast.error(data.error);
      }
    } catch (err) {
      toast.error("Veriler yüklenemedi");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  const sendReminder = async (empId: string) => {
    toast.promise(
      fetch("/api/onboarding/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: empId })
      }),
      {
        loading: "Hatırlatıcı gönderiliyor...",
        success: "Bildirim gönderildi!",
        error: "Gönderim başarısız"
      }
    );
  };

  const handleBulkReminder = async () => {
    toast.promise(
      fetch("/api/onboarding/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulk: true })
      }),
      {
        loading: "Toplu hatırlatma başlatılıyor...",
        success: "Tüm eksik evraklı personellere bildirim gönderildi!",
        error: "Toplu gönderim başarısız"
      }
    );
  };

  const handleApproveDoc = async (fileId: string) => {
    toast.promise(
      fetch("/api/onboarding/tracking", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId, status: "APPROVED", note: "IK tarafından onaylandı." })
      }).then(res => {
         if (!res.ok) throw new Error("Onay başarısız");
         return res.json();
      }).then(() => fetchTracking()),
      {
        loading: "Onaylanıyor...",
        success: "Belge onaylandı!",
        error: "Onay işlemi başarısız"
      }
    );
  };

  const filteredEmployees = employees.filter(e => {
    if (isEmployee && e.email !== session?.user?.email) return false;
    return `${e.firstName} ${e.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
           e.department?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
    </div>
  );

  const completedCount = employees.filter(e => e.progress === 100).length;
  const pendingCount = employees.filter(e => e.progress < 100).length;
  const avgProgress = employees.length > 0 ? Math.round(employees.reduce((acc, e) => acc + e.progress, 0) / employees.length) : 100;

  return (
    <div className="space-y-6 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={isEmployee ? "Evrak durumum" : "Oryantasyon takibi"}
          subtitle={isEmployee 
            ? "Eksik evraklarınızı takip edebilir ve dijital olarak yükleyerek sürecinizi tamamlayabilirsiniz." 
            : "Personel belgelerini izleyin, onaylayın ve eksikler için hatırlatıcılar gönderin."}
          icon={<FileText className="w-6 h-6 text-indigo-600" />}
          onSearch={(q) => setSearchTerm(q)}
          searchPlaceholder="Personel veya departman ara..."
          rightContent={!isEmployee && (
            <button 
              onClick={handleBulkReminder}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all flex items-center gap-2 shadow-sm"
            >
              <Mail className="w-4 h-4" />
              <span>Eksiklere hatırlat</span>
            </button>
          )}
        />
      </div>

      <div className="-mt-4">
        <DashboardStats 
          isSuperAdmin={!isEmployee}
          stats={[
            {
              id: 'onboarding_total',
              title: 'Toplam Çalışan',
              value: employees.length,
              subtitle: 'Sistemde kayıtlı',
              icon: <Users className="w-5 h-5" />,
              colorClass: 'bg-blue-600',
              detailType: 'table'
            },
            {
              id: 'onboarding_completed',
              title: 'Tamamlanan',
              value: completedCount,
              subtitle: 'Eksiksiz dosyalar',
              icon: <CheckCircle2 className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'onboarding_pending',
              title: 'Devam Eden',
              value: pendingCount,
              subtitle: 'Eksik evrağı olanlar',
              icon: <Clock className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'compliance_score',
              title: 'Ortalama İlerleme',
              value: `%${avgProgress}`,
              subtitle: 'Genel tamamlanma oranı',
              icon: <Sparkles className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'performance',
              perfValue: avgProgress
            }
          ]}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
             <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
               <ListChecks className="w-5 h-5" />
             </div>
             <div>
                <h3 className="font-semibold text-slate-800">Personel Listesi</h3>
                <p className="text-xs text-slate-500 mt-0.5">Toplam {filteredEmployees.length} kayıt bulunuyor.</p>
             </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-white">
                <th className="px-6 py-4 text-xs font-medium text-slate-500 w-[30%]">Personel Bilgisi</th>
                <th className="px-6 py-4 text-xs font-medium text-slate-500 w-[25%]">Departman / Unvan</th>
                <th className="px-6 py-4 text-xs font-medium text-slate-500 w-[35%]">İlerleme Durumu</th>
                <th className="px-6 py-4 text-xs font-medium text-slate-500 w-[10%] text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredEmployees.map((emp) => {
                const totalDocs = emp.files?.length || 0;
                const compDocs = emp.files?.filter((f: any) => f.status === "APPROVED").length || 0;

                return (
                <tr key={emp.id} className="hover:bg-slate-50/60 transition-colors group cursor-pointer" onClick={() => setSelectedEmp(emp)}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-medium text-sm">
                        {emp.firstName[0]}{emp.lastName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">{emp.firstName} {emp.lastName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-slate-700">{emp.department || "-"}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{emp.title || "-"}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[140px]">
                            <div 
                                className={clsx(
                                "h-full transition-all duration-1000",
                                emp.progress === 100 ? "bg-emerald-500" : emp.progress > 50 ? "bg-indigo-500" : "bg-amber-500"
                                )}
                                style={{ width: `${emp.progress}%` }}
                            />
                        </div>
                        <div className="flex flex-col">
                           <span className={clsx(
                               "text-sm font-medium",
                               emp.progress === 100 ? "text-emerald-600" : "text-slate-700"
                           )}>%{emp.progress}</span>
                           <span className="text-[10px] text-slate-400">{compDocs} / {totalDocs} Belge</span>
                        </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              )})}
            </tbody>
          </table>
          {filteredEmployees.length === 0 && (
            <div className="p-12 text-center text-slate-500 text-sm">
              Kayıt bulunamadı.
            </div>
          )}
        </div>
      </div>

      {/* Details Drawer */}
      {selectedEmp && (
        <div className="fixed inset-0 z-[100] flex justify-end">
           <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-sm" onClick={() => setSelectedEmp(null)} />
           <div className="w-full max-w-lg h-full bg-white shadow-2xl relative flex flex-col animate-in slide-in-from-right duration-300">
              
              <div className="flex items-center justify-between p-6 border-b border-slate-100">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center font-medium text-lg">
                      {selectedEmp.firstName[0]}{selectedEmp.lastName[0]}
                   </div>
                   <div>
                      <h2 className="text-lg font-semibold text-slate-900">{selectedEmp.firstName} {selectedEmp.lastName}</h2>
                      <p className="text-sm text-slate-500">{selectedEmp.department || "Departman Yok"}</p>
                   </div>
                </div>
                <div className="flex items-center gap-2">
                   {!isEmployee && selectedEmp.progress < 100 && (
                     <button 
                       onClick={() => sendReminder(selectedEmp.id)}
                       className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                       title="Hatırlat"
                     >
                       <Mail className="w-5 h-5" />
                     </button>
                   )}
                   <button 
                     onClick={() => setSelectedEmp(null)}
                     className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                   >
                     <XCircle className="w-6 h-6" />
                   </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
                 <div className="space-y-4">
                    <h3 className="text-sm font-medium text-slate-800 flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" /> Belgeler
                    </h3>
                    
                    <div className="space-y-3">
                        {selectedEmp.files?.length > 0 ? selectedEmp.files.map((doc: any, idx: number) => {
                            let badgeClass = "bg-slate-100 text-slate-600";
                            let badgeLabel = "Bekliyor";
                            if (doc.status === "APPROVED") {
                                badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200/50";
                                badgeLabel = "Onaylandı";
                            } else if (doc.status === "SUBMITTED") {
                                badgeClass = "bg-blue-50 text-blue-700 border-blue-200/50";
                                badgeLabel = "İncelemede";
                            } else if (doc.status === "REJECTED") {
                                badgeClass = "bg-rose-50 text-rose-700 border-rose-200/50";
                                badgeLabel = "Reddedildi";
                            }

                            // Expiry check
                            const isExpired = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                            if (isExpired && doc.status === "APPROVED") {
                                badgeClass = "bg-rose-50 text-rose-700 border-rose-200/50";
                                badgeLabel = "Süresi Doldu";
                            }

                            return (
                            <div key={idx} className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex items-center justify-between hover:border-slate-300 transition-colors">
                                <div className="flex items-start gap-3">
                                    <div className="mt-0.5">
                                      {doc.status === "APPROVED" && !isExpired ? (
                                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                                      ) : doc.status === "SUBMITTED" ? (
                                          <ShieldCheck className="w-5 h-5 text-blue-500" />
                                      ) : (
                                          <FileText className="w-5 h-5 text-slate-400" />
                                      )}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-slate-800">{doc.name}</p>
                                        <div className="flex items-center gap-2 mt-1.5">
                                            <span className={clsx("px-2 py-0.5 text-[11px] font-medium rounded-md border", badgeClass)}>
                                                {badgeLabel}
                                            </span>
                                            {doc.expiryDate && (
                                              <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {new Date(doc.expiryDate).toLocaleDateString('tr-TR')}
                                              </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {!isEmployee && (doc.status === "SUBMITTED" || doc.status === "PENDING") && (
                                        <button 
                                          onClick={() => handleApproveDoc(doc.id)}
                                          className="text-[11px] font-medium px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors"
                                        >
                                          Onayla
                                        </button>
                                    )}
                                </div>
                            </div>
                            );
                        }) : (
                            <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl bg-white">
                                <p className="text-sm text-slate-500">Henüz döküman yüklenmemiş.</p>
                            </div>
                        )}
                    </div>
                 </div>
              </div>

           </div>
        </div>
      )}
    </div>
  );
}

