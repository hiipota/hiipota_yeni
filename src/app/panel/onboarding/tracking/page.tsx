"use client";

import { useState, useEffect } from "react";
import { 
  Users, Search, Filter, 
  Mail, Clock, CheckCircle2, 
  AlertTriangle, Loader2, MoreHorizontal,
  FileText, Download, Eye, 
  ChevronRight, ArrowUpRight,
  Sparkles,
  Info,
  XCircle,
  ScanLine,
  Calendar,
  Zap,
  ListChecks
} from "lucide-react";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function OnboardingTrackingPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<"PROGRESS" | "VALIDITY">("PROGRESS");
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
        success: "E-posta kuyruğa eklendi ve bildirim gönderildi!",
        error: "Gönderim sırasında bir hata oluştu"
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
    <div className="space-y-4 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={isEmployee ? "EVRAK DURUMUM" : "EVRAK & ONBOARDING TAKİBİ"}
          subtitle={isEmployee 
            ? "Eksik evraklarınızı takip edebilir ve dijital olarak yükleyerek sürecinizi tamamlayabilirsiniz." 
            : "Tüm personelin işe giriş evraklarını izleyin, onaylayın ve eksikler için otomatik hatırlatıcılar gönderin."}
          icon={<FileText className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => setSearchTerm(q)}
          searchPlaceholder="Personel veya departman ara..."
          rightContent={!isEmployee && (
            <div className="flex items-center gap-3">
              <button 
                onClick={handleBulkReminder}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group"
              >
                <Mail className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                <span>TOPLU HATIRLATMA</span>
              </button>
            </div>
          )}
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={!isEmployee}
          stats={[
            {
              id: 'onboarding_completed',
              title: 'Tamamlanan',
              value: completedCount,
              subtitle: 'Arşivlenmiş Kayıt',
              icon: <CheckCircle2 className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'onboarding_pending',
              title: 'Bekleyen',
              value: pendingCount,
              subtitle: 'Süreç Devam Ediyor',
              icon: <Clock className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'validity_alerts',
              title: 'Süresi Dolan',
              value: 3,
              subtitle: 'Yenileme Gerekli',
              icon: <Calendar className="w-5 h-5" />,
              colorClass: 'bg-rose-600',
              detailType: 'table'
            },
            {
              id: 'compliance_score',
              title: 'Genel Uyum',
              value: `%${avgProgress}`,
              subtitle: 'Başarı Oranı',
              icon: <Sparkles className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'performance',
              perfValue: avgProgress
            }
          ]}
        />
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-100/50 rounded-2xl border border-slate-200/60 w-fit ml-4">
        <button 
          onClick={() => setActiveTab("PROGRESS")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2",
            activeTab === "PROGRESS" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          <Zap className="w-3.5 h-3.5" /> Süreç Takibi
        </button>
        <button 
          onClick={() => setActiveTab("VALIDITY")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all flex items-center gap-2",
            activeTab === "VALIDITY" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          <Calendar className="w-3.5 h-3.5" /> Geçerlilik Takibi
        </button>
      </div>

      {/* List Section */}
      <div className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/30">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-800 uppercase italic">
                {activeTab === "PROGRESS" ? "PERSONEL LİSTESİ" : "BELGE GEÇERLİLİK RAPORU"}
              </h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase italic tracking-widest">TOPLAM {filteredEmployees.length} KAYIT</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
             <button className="px-6 py-3.5 bg-white border border-slate-200 rounded-2xl text-slate-600 font-black text-[10px] uppercase italic hover:border-indigo-200 transition-all shadow-sm flex items-center gap-2">
                <Filter className="w-4 h-4" /> FİLTRELE
             </button>
             {!isEmployee && activeTab === "PROGRESS" && (
                <button className="px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase italic hover:bg-black transition-all shadow-lg">
                   YENİ EVRAK TALEBİ
                </button>
             )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-50">
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Personel</th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                  {activeTab === "PROGRESS" ? "Departman / Unvan" : "Döküman Tipi"}
                </th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                  {activeTab === "PROGRESS" ? "Evrak Durumu" : "Geçerlilik Tarihi"}
                </th>
                <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic text-center">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 font-black italic shadow-inner group-hover:scale-110 transition-transform">
                        {emp.firstName[0]}{emp.lastName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-900 uppercase italic tracking-tight">{emp.firstName} {emp.lastName}</p>
                        <p className="text-[10px] text-slate-400 font-bold mt-0.5">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    {activeTab === "PROGRESS" ? (
                        <div className="inline-flex flex-col">
                            <span className="text-[11px] font-black text-slate-700 uppercase italic">{emp.department || "-"}</span>
                            <span className="text-[9px] text-slate-400 font-bold uppercase">{emp.title || "-"}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-slate-400" />
                            <span className="text-[11px] font-black text-slate-700 uppercase italic">Ehliyet / Pasaport</span>
                        </div>
                    )}
                  </td>
                  <td className="px-8 py-6">
                    {activeTab === "PROGRESS" ? (
                        <div className="flex items-center gap-4">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[120px]">
                                <div 
                                    className={clsx(
                                    "h-full transition-all duration-1000",
                                    emp.progress === 100 ? "bg-emerald-500" : emp.progress > 50 ? "bg-indigo-500" : "bg-amber-500"
                                    )}
                                    style={{ width: `${emp.progress}%` }}
                                />
                            </div>
                            <span className={clsx(
                                "text-[10px] font-black italic",
                                emp.progress === 100 ? "text-emerald-600" : "text-slate-500"
                            )}>%{emp.progress}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                             <Clock className="w-4 h-4 text-rose-500" />
                             <span className="text-[11px] font-black text-rose-600 uppercase italic">14.06.2024 (28 Gün Kaldı)</span>
                        </div>
                    )}
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => setSelectedEmp(emp)}
                        className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase italic hover:bg-indigo-100 transition-all"
                      >
                        DETAYLAR
                      </button>
                      {!isEmployee && (
                        <>
                          <button 
                            onClick={() => sendReminder(emp.id)}
                            className="p-2.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details Drawer */}
      {selectedEmp && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-end">
           <div className="bg-white w-full max-w-2xl h-full shadow-2xl animate-in slide-in-from-right duration-500 flex flex-col relative">
              <button 
                onClick={() => setSelectedEmp(null)}
                className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-all"
              >
                <XCircle className="w-6 h-6" />
              </button>

              <div className="p-12 border-b border-slate-100 bg-slate-50/50">
                 <div className="flex items-center gap-6 mb-8">
                    <div className="w-20 h-20 rounded-[2rem] bg-indigo-600 text-white flex items-center justify-center text-3xl font-black italic shadow-2xl shadow-indigo-200">
                       {selectedEmp.firstName[0]}{selectedEmp.lastName[0]}
                    </div>
                    <div>
                       <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter leading-none">{selectedEmp.firstName} {selectedEmp.lastName}</h2>
                       <p className="text-[10px] font-black text-slate-400 uppercase italic mt-2 tracking-widest">{selectedEmp.department} • Onboarding Süreci</p>
                    </div>
                 </div>

                 <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-3xl border border-slate-100 text-center">
                       <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1">Döküman Uyum</p>
                       <p className="text-xs font-black text-indigo-600 uppercase italic">%{selectedEmp.progress}</p>
                    </div>
                    <div className="bg-white p-4 rounded-3xl border border-slate-100 text-center">
                       <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1">Aksiyonlar</p>
                       <p className="text-xs font-black text-slate-800 uppercase italic">3 / 5 Tamam</p>
                    </div>
                    <div className="bg-white p-4 rounded-3xl border border-slate-100 text-center">
                       <p className="text-[9px] font-black text-slate-400 uppercase italic mb-1">OCR Durumu</p>
                       <p className="text-xs font-black text-emerald-500 uppercase italic flex items-center justify-center gap-1">
                           <ScanLine className="w-3 h-3" /> DOĞRULANDI
                       </p>
                    </div>
                 </div>
              </div>

              <div className="flex-1 overflow-y-auto p-12 space-y-10 scrollbar-hide">
                 
                 {/* OCR & Data Validation Section */}
                 <section className="space-y-4">
                     <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic flex items-center gap-2">
                         <ScanLine className="w-4 h-4" /> OCR & VERİ DOĞRULAMA
                     </h3>
                     <div className="bg-slate-900 rounded-[2rem] p-6 text-white border border-slate-800 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[9px] font-black text-indigo-400 uppercase italic">KİMLİK VERİLERİ (OTOMATİK)</span>
                            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[8px] font-black rounded-lg uppercase">Uyumlu</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-[8px] text-slate-500 font-black uppercase italic">TC KİMLİK NO</p>
                                <p className="text-xs font-mono font-bold tracking-widest mt-0.5">123****890</p>
                            </div>
                            <div>
                                <p className="text-[8px] text-slate-500 font-black uppercase italic">DOĞUM TARİHİ</p>
                                <p className="text-xs font-bold mt-0.5">15.05.1992</p>
                            </div>
                        </div>
                        <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <p className="text-[9px] text-slate-400 font-medium italic">Yüklenen kimlik görseli ile sistemdeki veriler %100 eşleşti.</p>
                        </div>
                     </div>
                 </section>

                 <section className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic flex items-center gap-2">
                        <FileText className="w-4 h-4" /> BELGE LİSTESİ
                    </h3>
                    <div className="space-y-4">
                        {selectedEmp.files?.length > 0 ? selectedEmp.files.map((doc: any, idx: number) => (
                            <div key={idx} className="flex items-center justify-between p-5 bg-slate-50/50 rounded-3xl border border-slate-100 group hover:border-indigo-200 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className={clsx(
                                        "w-10 h-10 rounded-xl flex items-center justify-center",
                                        doc.status === "APPROVED" ? "bg-emerald-50 text-emerald-500" : doc.status === "SUBMITTED" ? "bg-blue-50 text-blue-500" : "bg-white text-slate-300"
                                    )}>
                                        <FileText className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-800 uppercase italic">{doc.name}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[9px] text-slate-400 font-bold uppercase">
                                                {doc.status === "APPROVED" ? "Onaylandı" : doc.status === "SUBMITTED" ? "İncelemede" : "Bekliyor"}
                                            </span>
                                            {doc.ocrData && <span className="text-[8px] bg-indigo-50 text-indigo-600 px-1.5 rounded font-black uppercase italic flex items-center gap-1"><ScanLine className="w-2 h-2" /> OCR</span>}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:text-slate-900"><Eye className="w-4 h-4" /></button>
                                </div>
                            </div>
                        )) : (
                            <div className="p-10 text-center border-2 border-dashed border-slate-100 rounded-[2.5rem]">
                                <p className="text-[10px] font-bold text-slate-400 uppercase italic">Henüz döküman yüklenmemiş</p>
                            </div>
                        )}
                    </div>
                 </section>

                 <section className="space-y-4">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic flex items-center gap-2">
                        <ListChecks className="w-4 h-4" /> ONBOARDING AKSİYONLARI (CHECKLIST)
                    </h3>
                    <div className="space-y-3">
                        {[
                            { title: "Kurumsal Oryantasyon Eğitimi", done: true },
                            { title: "Bilgi Güvenliği Farkındalık Testi", done: true },
                            { title: "PC / Ekipman Teslimatı", done: false },
                            { title: "E-Posta & Slack Erişimi", done: false }
                        ].map((task, idx) => (
                            <div key={idx} className="flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all cursor-pointer">
                                <div className="flex items-center gap-3">
                                    <div className={clsx(
                                        "w-5 h-5 rounded-md border flex items-center justify-center transition-all",
                                        task.done ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300 bg-white"
                                    )}>
                                        {task.done && <CheckCircle2 className="w-3.5 h-3.5" />}
                                    </div>
                                    <span className={clsx(
                                        "text-xs font-bold uppercase italic",
                                        task.done ? "text-slate-400 line-through" : "text-slate-700"
                                    )}>{task.title}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                 </section>

                 <div className="pt-10">
                    <button 
                      onClick={() => sendReminder(selectedEmp.id)}
                      className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-xs uppercase italic hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-100 flex items-center justify-center gap-3"
                    >
                       <Mail className="w-5 h-5" /> EKSİKLER İÇİN MAİL AT
                    </button>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
}
