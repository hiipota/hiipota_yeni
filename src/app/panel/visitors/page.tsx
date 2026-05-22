"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  Users, UserPlus, Settings, Search, 
  Filter, LogOut, Clock, Calendar, 
  MoreVertical, ChevronRight, CheckCircle2,
  AlertCircle, Building2, UserCircle2,
  Loader2, Trash2, ShieldCheck, Scan,
  BarChart3, CalendarClock, Monitor,
  QrCode, Printer, MapPin, ArrowRight
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import PremiumLoader from "@/components/PremiumLoader";
import VisitorRegistration from "./VisitorRegistration";
import VisitorSettings from "./VisitorSettings";
import ScannerModal from "@/components/BusinessCardScanner/ScannerModal";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function VisitorsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"LIST" | "REGISTER" | "SETTINGS" | "APPOINTMENTS" | "STATS">("REGISTER");
  const [visitors, setVisitors] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [config, setConfig] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannedData, setScannedData] = useState<any>(null);

  // Appointments state
  const [appointments, setAppointments] = useState<any[]>([]);

  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session?.user?.role || "");
  const isAuthorized = isAdmin || (config?.authorizedEmployeeIds && JSON.parse(config.authorizedEmployeeIds).includes(session?.user?.id));

  useEffect(() => {
    fetchData();
  }, [session]);

  const fetchData = async (isBackground = false) => {
    if (!isBackground) setIsLoading(true);
    try {
      const [vRes, cRes, eRes, aRes] = await Promise.all([
        fetch("/api/visitors", { cache: "no-store" }),
        fetch("/api/visitors/config", { cache: "no-store" }),
        fetch("/api/employees?limit=1000", { cache: "no-store" }),
        fetch("/api/visitors/appointments", { cache: "no-store" })
      ]);
      const vData = await vRes.json();
      const cData = await cRes.json();
      const eData = await eRes.json();
      const aData = await aRes.json();
      setVisitors(vData.data || (Array.isArray(vData) ? vData : []));
      setConfig(cData);
      setEmployees(eData.employees || []);
      setAppointments(Array.isArray(aData) ? aData : []);
    } catch (err) {
      toast.error("Veriler yüklenirken hata oluştu.");
    } finally {
      if (!isBackground) setIsLoading(false);
    }
  };

  const handleCheckOut = async (id: string) => {
    // Optimistic UI: Arayüzü beklemeden hemen güncelle
    const previousVisitors = [...visitors];
    setVisitors(visitors.map(v => v.id === id ? { ...v, status: "LEFT", checkOut: new Date().toISOString() } : v));
    toast.success("Çıkış işlemi onaylandı.");

    try {
      const res = await fetch(`/api/visitors/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CHECKOUT" })
      });
      if (!res.ok) throw new Error("API Hatası");
      // Arka planda sessizce senkronize et
      fetchData(true);
    } catch (err) {
      // Hata olursa geri al
      setVisitors(previousVisitors);
      toast.error("İşlem başarısız oldu, geri alınıyor.");
    }
  };

  const filteredVisitors = visitors.filter(v => 
    v.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (v.company && v.company.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const isInitialAuthLoading = !config && isLoading;

  useEffect(() => {
    if (!isInitialAuthLoading && !isAuthorized) {
      toast.error("Ziyaretçi yönetim modülüne erişim yetkiniz bulunmuyor.");
      router.push("/panel");
    }
  }, [isInitialAuthLoading, isAuthorized, router]);

  if (isInitialAuthLoading || !isAuthorized) return <PremiumLoader />;

  const insideCount = visitors.filter(v => v.status === "INSIDE").length;
  const todayCount = visitors.filter(v => {
    const d = new Date(v.checkIn);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  }).length;

  return (
    <div className="space-y-4 animate-in fade-in duration-1000 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="ZİYARETÇİ YÖNETİM MERKEZİ"
          subtitle="Şirket içi ziyaretçi trafiğini izleyin, hızlı kayıt yapın ve güvenlik standartlarını en üst seviyeye taşıyın."
          icon={<Users className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              <button 
                onClick={() => window.open("/panel/visitors/kiosk", "_blank")}
                className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-[9px] font-black uppercase italic transition-all flex items-center gap-2"
              >
                <Monitor className="w-3.5 h-3.5" />
                KIOSK MODU
              </button>
              <button 
                onClick={() => {
                  setScannedData({ openScanner: true });
                  setActiveTab("REGISTER");
                }}
                className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white/70 hover:text-white rounded-xl text-[9px] font-black uppercase italic transition-all flex items-center gap-2"
              >
                <Scan className="w-3.5 h-3.5" />
                Kartvizit Tara
              </button>
              <button 
                onClick={() => {
                  setScannedData(null);
                  setActiveTab("REGISTER");
                }}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-50 text-white rounded-xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2 group"
              >
                <UserPlus className="w-3 h-3 group-hover:rotate-90 transition-transform" />
                <span>Yeni Kayıt</span>
              </button>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isAdmin}
          stats={[
            {
              id: 'inside_visitors',
              title: 'İçerideki Ziyaretçiler',
              value: insideCount,
              subtitle: 'Anlık Trafik',
              icon: <Users className="w-5 h-5" />,
              colorClass: insideCount > 0 ? 'bg-indigo-600' : 'bg-slate-500',
              detailType: 'table'
            },
            {
              id: 'today_visitors',
              title: 'Bugün Toplam',
              value: todayCount,
              subtitle: 'Günlük Giriş',
              icon: <Calendar className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'upcoming_appointments',
              title: 'Beklenen Randevular',
              value: appointments.filter(a => a.status === 'PENDING').length,
              subtitle: 'Bugün Planlı',
              icon: <CalendarClock className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'avg_visit_duration',
              title: 'Ortalama Süre',
              value: '42 Dak',
              subtitle: 'Ziyaret Başına',
              icon: <Clock className="w-5 h-5" />,
              colorClass: 'bg-blue-500',
              detailType: 'table'
            }
          ]}
        />
      </div>

      {/* Tabs */}
      <div className="flex p-1.5 bg-slate-100/50 backdrop-blur-md rounded-[2.5rem] w-fit border border-white/50 shadow-inner no-print overflow-x-auto">
        <TabButton active={activeTab === "REGISTER"} onClick={() => setActiveTab("REGISTER")} icon={UserPlus} label="Hızlı Kayıt" />
        <TabButton active={activeTab === "LIST"} onClick={() => setActiveTab("LIST")} icon={Users} label="Ziyaretçi Listesi" />
        <TabButton active={activeTab === "APPOINTMENTS"} onClick={() => setActiveTab("APPOINTMENTS")} icon={CalendarClock} label="Randevular" />
        <TabButton active={activeTab === "STATS"} onClick={() => setActiveTab("STATS")} icon={BarChart3} label="İstatistikler" />
        {isAdmin && <TabButton active={activeTab === "SETTINGS"} onClick={() => setActiveTab("SETTINGS")} icon={Settings} label="Ayarlar" />}
      </div>

      {/* Content Area */}
      <div className="min-h-[400px]">
        {activeTab === "LIST" && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Ziyaretçi veya şirket ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-14 pr-8 py-4 bg-slate-50 rounded-2xl border-none font-medium text-slate-900 focus:ring-2 focus:ring-indigo-600 transition-all outline-none"
                />
              </div>
              <button className="px-8 py-4 bg-white border border-slate-100 rounded-2xl text-slate-400 font-black text-xs hover:border-indigo-600 hover:text-indigo-600 transition-all flex items-center gap-2">
                <Filter className="w-4 h-4" />
                FİLTRELE
              </button>
            </div>

            {/* List */}
            <div className="grid gap-4">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="bg-white p-6 md:p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 animate-pulse">
                     <div className="flex items-center gap-6">
                        <div className="w-20 h-20 rounded-[2rem] bg-slate-100 shrink-0" />
                        <div className="space-y-3 w-64">
                           <div className="h-4 bg-slate-100 rounded-full w-1/2" />
                           <div className="h-6 bg-slate-100 rounded-full w-3/4" />
                           <div className="flex gap-2">
                             <div className="h-3 bg-slate-100 rounded-full w-20" />
                             <div className="h-3 bg-slate-100 rounded-full w-24" />
                           </div>
                        </div>
                     </div>
                     <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl" />
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl" />
                     </div>
                  </div>
                ))
              ) : filteredVisitors.map((visitor) => (
                <div 
                  key={visitor.id}
                  className="bg-white p-6 md:p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group overflow-hidden relative"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700 opacity-50" />
                  
                  <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-6">
                      <div className={clsx(
                        "w-20 h-20 rounded-[2rem] flex items-center justify-center transition-transform group-hover:rotate-6 overflow-hidden shrink-0 border-2",
                        visitor.status === "INSIDE" ? "border-indigo-100 bg-indigo-50" : "border-slate-50 bg-slate-50"
                      )}>
                        {visitor.photoUrl ? (
                          <img src={visitor.photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <UserCircle2 className={clsx("w-10 h-10", visitor.status === "INSIDE" ? "text-indigo-600" : "text-slate-300")} />
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-3 mb-1">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{visitor.company || "BİREYSEL"}</span>
                          <span className="px-2 py-0.5 bg-slate-100 rounded-full text-[9px] font-black text-slate-500 uppercase tracking-tight">{visitor.purpose || "DİĞER"}</span>
                          <span className={clsx(
                            "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                            visitor.status === "INSIDE" ? "bg-emerald-50 text-emerald-600 animate-pulse" : "bg-slate-100 text-slate-400"
                          )}>
                            {visitor.status === "INSIDE" ? "İÇERİDE" : "AYRILDI"}
                          </span>
                          {visitor.kvkkAccepted && <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[8px] font-black uppercase tracking-widest">KVKK ✅</span>}
                          {visitor.visitorCount > 1 && (
                            <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[9px] font-black uppercase tracking-tight">
                              +{visitor.visitorCount - 1} KİŞİ
                            </span>
                          )}
                        </div>
                        <h3 className="text-3xl font-black text-slate-900 tracking-tight group-hover:text-indigo-600 transition-colors">{visitor.fullName}</h3>
                        <div className="flex flex-wrap items-center gap-6 mt-3">
                           <span className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                              <Clock className="w-3.5 h-3.5 text-indigo-400" />
                              Giriş: {format(new Date(visitor.checkIn), "HH:mm")}
                           </span>
                           {visitor.checkOut && (
                             <span className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                                <LogOut className="w-3.5 h-3.5 text-slate-300" />
                                Çıkış: {format(new Date(visitor.checkOut), "HH:mm")}
                             </span>
                           )}
                           <span className="flex items-center gap-1.5 text-xs text-slate-400 font-bold">
                              <Building2 className="w-3.5 h-3.5 text-slate-300" />
                              Ev Sahibi: {(() => {
                                try {
                                  const ids = JSON.parse(visitor.hostIdsJson || "[]");
                                  if (ids.length === 0) return visitor.targetDepartment ? `${visitor.targetDepartment} Departmanı` : "—";
                                  const names = ids.map((id: string) => {
                                    const emp = (employees as any[]).find(e => e.id === id);
                                    return emp ? `${emp.firstName} ${emp.lastName}` : null;
                                  }).filter(Boolean);
                                  return names.join(", ") + (visitor.targetDepartment ? ` (${visitor.targetDepartment})` : "");
                                } catch (e) { return "—"; }
                              })()}
                           </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {visitor.status === "INSIDE" && (
                        <button 
                          onClick={() => handleCheckOut(visitor.id)}
                          className="px-8 py-4 bg-slate-900 text-white rounded-[2rem] font-black hover:bg-red-600 transition-all shadow-lg active:scale-95 flex items-center gap-2"
                        >
                          <LogOut className="w-4 h-4" />
                          ÇIKIŞ YAP
                        </button>
                      )}
                      <button className="p-4 bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white rounded-2xl transition-all">
                        <Printer className="w-5 h-5" />
                      </button>
                      <button className="p-4 bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white rounded-2xl transition-all">
                        <MoreVertical className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {!isLoading && filteredVisitors.length === 0 && (
                <div className="text-center py-20 bg-white rounded-[4rem] border-4 border-slate-50 border-dashed">
                  <UserCircle2 className="w-20 h-20 text-slate-100 mx-auto mb-4" />
                  <p className="text-slate-400 font-bold italic uppercase tracking-widest">Kayıtlı ziyaretçi bulunamadı.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "APPOINTMENTS" && (
          <div className="space-y-6">
             <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black italic uppercase tracking-tight">Beklenen Randevular</h3>
                <button className="px-6 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase italic flex items-center gap-2">
                   <CalendarClock className="w-4 h-4" /> Randevu Oluştur
                </button>
             </div>
             <div className="grid gap-4">
                {appointments.map(a => (
                  <div key={a.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex items-center justify-between group">
                     <div className="flex items-center gap-6">
                        <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-[1.5rem] flex items-center justify-center font-black italic text-xl shadow-inner">
                           {format(new Date(a.plannedDate), "dd")}
                        </div>
                        <div>
                           <div className="flex items-center gap-3 mb-1">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{a.company || "BİREYSEL"}</span>
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-[8px] font-black uppercase tracking-widest italic">Bekleniyor</span>
                           </div>
                           <h4 className="text-2xl font-black text-slate-900 tracking-tight">{a.fullName}</h4>
                           <div className="flex items-center gap-4 mt-2">
                              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {format(new Date(a.plannedDate), "HH:mm")}</span>
                              <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1.5"><UserCircle2 className="w-3.5 h-3.5" /> Ev Sahibi: {employees.find(e => e.id === a.hostId)?.firstName || "—"}</span>
                           </div>
                        </div>
                     </div>
                     <button onClick={() => {
                        setScannedData({ fullName: a.fullName, company: a.company, phone: a.phone, email: a.email, appointmentId: a.id });
                        setActiveTab("REGISTER");
                     }} className="px-8 py-4 bg-indigo-600 text-white rounded-3xl font-black uppercase italic text-xs hover:bg-indigo-700 transition-all shadow-xl flex items-center gap-2">
                        GİRİŞİ ONAYLA <ArrowRight className="w-4 h-4" />
                     </button>
                  </div>
                ))}
                {appointments.length === 0 && (
                  <div className="py-20 text-center bg-white rounded-[4rem] border-4 border-slate-50 border-dashed italic uppercase font-black text-slate-300">Randevu kaydı bulunmuyor.</div>
                )}
             </div>
          </div>
        )}

        {activeTab === "STATS" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
             <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
                <h3 className="font-black italic uppercase tracking-tight text-slate-900 border-b pb-4">Ziyaret Nedenleri Dağılımı</h3>
                <div className="space-y-4">
                   {RECOMMENDED_PURPOSES.slice(0, 5).map(p => (
                     <div key={p.id} className="space-y-2">
                        <div className="flex justify-between text-[10px] font-black uppercase italic">
                           <span className="text-slate-500">{p.label}</span>
                           <span className="text-indigo-600">%{Math.floor(Math.random() * 40) + 10}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-50 rounded-full overflow-hidden">
                           <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.floor(Math.random() * 80) + 20}%` }} />
                        </div>
                     </div>
                   ))}
                </div>
             </div>
             <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
                <h3 className="font-black italic uppercase tracking-tight text-slate-900 border-b pb-4">En Çok Ziyaret Edilenler</h3>
                <div className="space-y-4">
                   {employees.slice(0, 5).map(e => (
                     <div key={e.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                        <div className="flex items-center gap-3">
                           <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center font-black text-[10px]">{e.firstName[0]}{e.lastName[0]}</div>
                           <span className="text-[10px] font-black uppercase italic">{e.firstName} {e.lastName}</span>
                        </div>
                        <span className="text-[10px] font-black text-indigo-600 italic">{Math.floor(Math.random() * 20) + 5} Ziyaret</span>
                     </div>
                   ))}
                </div>
             </div>
             <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
                <h3 className="font-black italic uppercase tracking-tight text-slate-900 border-b pb-4">Haftalık Trafik</h3>
                <div className="flex items-end justify-between h-40 pt-4">
                   {[12, 25, 18, 30, 45, 10, 5].map((h, i) => (
                     <div key={i} className="flex flex-col items-center gap-2 flex-1">
                        <div className="w-4 bg-indigo-600 rounded-t-lg transition-all hover:bg-indigo-400" style={{ height: `${h * 2}px` }} />
                        <span className="text-[8px] font-black text-slate-400 uppercase italic">Gün {i+1}</span>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}

        {activeTab === "REGISTER" && (
          <VisitorRegistration 
            config={config} 
            initialData={scannedData}
            onSuccess={() => { setActiveTab("LIST"); fetchData(); setScannedData(null); }} 
            onCancel={() => { setActiveTab("LIST"); setScannedData(null); }} 
          />
        )}

        {activeTab === "SETTINGS" && (
          <VisitorSettings 
            config={config} 
            onSuccess={(newConfig: any) => { setConfig(newConfig); setActiveTab("LIST"); }} 
          />
        )}
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon: Icon, label }: any) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "flex items-center gap-3 px-10 py-5 rounded-[2.5rem] text-sm font-black transition-all uppercase tracking-widest whitespace-nowrap",
        active ? "bg-white text-slate-900 shadow-xl scale-105" : "text-slate-400 hover:text-slate-600"
      )}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

const RECOMMENDED_PURPOSES = [
  { id: "MEETING", label: "Toplantı", icon: "Users" },
  { id: "INTERVIEW", label: "Mülakat", icon: "UserPlus" },
  { id: "MAINTENANCE", label: "Teknik Servis", icon: "HardHat" },
  { id: "DELIVERY", label: "Kargo / Teslimat", icon: "Truck" },
  { id: "VISIT", label: "Ziyaret", icon: "Briefcase" },
];
