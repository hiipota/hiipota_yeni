"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowLeft, User, Mail, Phone, Briefcase, Building2,
  Edit2, Save, X, Loader2, CheckCircle, Shield, UserX, Clock,
  PlayCircle, Users, FileText
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import EmployeeCV from "@/components/EmployeeCV";
import { Printer, Download, Share2, Search, Calendar, ShieldCheck, QrCode, Settings } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  title?: string;
  nationalId?: string;
  employmentStatus: string;
  photoUrl?: string | null;
  tenantId: string;
  tenant?: { name: string };
  firstManager?: { id: string; firstName: string; lastName: string };
  reportingManager?: { id: string; firstName: string; lastName: string };
  hireDate?: string | Date | null;
  seniorityDate?: string | Date | null;
  systemCode?: number;
  documents?: any[];
  offboardingRecord?: any;
  subordinates1?: any[];
  subordinates2?: any[];
  customFieldValues?: any[];
  offboardingChecklist?: string;
  qrDataConfigJson?: string;
}

const STATUS_OPTS = [
  { value: "ACTIVE", label: "Aktif", color: "text-green-600 bg-green-50" },
  { value: "PASSIVE", label: "Pasif", color: "text-slate-600 bg-slate-100" },
];

const DEFAULT_DEPARTMENTS = ["Yazılım", "İnsan Kaynakları", "Pazarlama", "Satış", "Muhasebe", "Müşteri Hizmetleri", "Operasyon", "Lojistik", "Üretim", "AR-GE", "Hukuk", "İdari İşler"];
const DEFAULT_TITLES = ["Uzman", "Kıdemli Uzman", "Müdür", "Direktör", "Koordinatör", "Asistan", "Lider", "Mühendis", "Analist", "Danışman"];

function Avatar({ name, size = "lg", photoUrl }: { name: string; size?: "sm" | "md" | "lg" | "xl"; photoUrl?: string | null }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["from-blue-500 to-indigo-600", "from-purple-500 to-pink-600", "from-emerald-500 to-teal-600", "from-amber-500 to-orange-600", "from-rose-500 to-red-600"];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-16 h-16 text-xl", xl: "w-24 h-24 text-3xl" };
  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoUrl} alt={name} className={`${sizes[size]} rounded-2xl object-cover shrink-0 border-4 border-white shadow-lg`} />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center text-white font-black shrink-0 shadow-lg`}>
      {initials}
    </div>
  );
}

export default function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const isEmployee = session?.user?.role === "EMPLOYEE";
  const canEdit = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes((session?.user as any)?.role ?? "");

  useEffect(() => {
    if (isEmployee) {
      router.push("/panel/employees");
    }
  }, [isEmployee, router]);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Employee>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [triggeringWorkflow, setTriggeringWorkflow] = useState(false);
  const [previewEmail, setPreviewEmail] = useState<{ to: string, subject: string, body: string } | null>(null);
  const [departments, setDepartments] = useState<string[]>(DEFAULT_DEPARTMENTS);
  const [titles, setTitles] = useState<string[]>(DEFAULT_TITLES);
  const [activeTab, setActiveTab] = useState<"info" | "team" | "docs" | "timeline">("info");
  const [showCV, setShowCV] = useState(false);
  const [timelineData, setTimelineData] = useState<any[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [onboardingStatus, setOnboardingStatus] = useState<any>(null);
  const [docSearch, setDocSearch] = useState("");
  const [showQRSettings, setShowQRSettings] = useState(false);
  const [qrConfig, setQrConfig] = useState<any>({ name: true, email: true, phone: true, title: true });
  const [offboardingChecklist, setOffboardingChecklist] = useState<any[]>([]);

  useEffect(() => {
    if (activeTab === "timeline" && timelineData.length === 0) {
      setTimelineLoading(true);
      fetch(`/api/employees/${id}/timeline`)
        .then(res => res.json())
        .then(data => {
          if (data.timeline) setTimelineData(data.timeline);
          setTimelineLoading(false);
        })
        .catch(() => setTimelineLoading(false));
    }
  }, [activeTab, id, timelineData.length]);

  const handleTriggerWorkflow = async () => {
    if (!employee) return;
    if (!confirm(`Bu personel için ${employee.employmentStatus === 'ACTIVE' ? 'İşe Giriş' : 'İşten Çıkış'} sürecini başlatmak istediğinize emin misiniz?`)) return;
    setTriggeringWorkflow(true);
    try {
      const res = await fetch("/api/movements/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId: employee.id, newStatus: employee.employmentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.previewEmail) {
          setPreviewEmail(data.previewEmail);
        } else {
          alert("Süreç başarıyla başlatıldı.");
        }
      } else {
        alert(data.error || "Süreç başlatılamadı.");
      }
    } catch (e) {
      alert("Bağlantı hatası.");
    }
    setTriggeringWorkflow(false);
  };

  useEffect(() => {
    fetch(`/api/employees/${id}`)
      .then((r) => r.json())
      .then((d) => { 
        setEmployee(d.employee); 
        setForm(d.employee); 
        setLoading(false); 
        
        // Fetch org data for editing
        if (d.employee?.tenantId) {
          Promise.all([
            fetch(`/api/admin/departments?tenantId=${d.employee.tenantId}`),
            fetch(`/api/admin/positions?tenantId=${d.employee.tenantId}`)
          ]).then(async ([deptRes, posRes]) => {
            const deptData = await deptRes.json();
            const posData = await posRes.json();
            if (deptData.departments?.length > 0) setDepartments(deptData.departments.map((dep: any) => dep.name));
            if (posData.positions?.length > 0) setTitles(posData.positions.map((pos: any) => pos.name));
          });
        }
      });

    // Fetch onboarding status
    fetch(`/api/onboarding/tracking?employeeId=${id}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setOnboardingStatus(data[0]);
        }
      })
      .catch(err => console.error("Onboarding fetch error:", err));
    
    if (employee?.offboardingChecklist) {
      try {
        setOffboardingChecklist(JSON.parse(employee.offboardingChecklist));
      } catch (e) {
        setOffboardingChecklist([]);
      }
    }
    if (employee?.qrDataConfigJson) {
      try {
        setQrConfig(JSON.parse(employee.qrDataConfigJson));
      } catch (e) {
        setQrConfig({ name: true, email: true, phone: true, title: true });
      }
    }
  }, [id, employee?.offboardingChecklist, employee?.qrDataConfigJson]);

  const handleSave = async () => {
    setSaving(true);
    const res = await fetch(`/api/employees/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);
    if (data.success) {
      setEmployee(data.employee);
      setForm(data.employee);
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleDeactivate = async () => {
    if (!confirm("Bu personeli pasife almak istediğinizden emin misiniz?")) return;
    await fetch(`/api/employees/${id}`, { method: "DELETE" });
    router.push("/panel/employees");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="text-center py-20 text-slate-400">
        <User className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p>Personel bulunamadı.</p>
        <Link href="/panel/employees" className="mt-3 text-blue-600 hover:underline text-sm flex items-center justify-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Listeye dön
        </Link>
      </div>
    );
  }

  const fullName = `${employee.firstName} ${employee.lastName}`;
  const status = STATUS_OPTS.find((s) => s.value === employee.employmentStatus) ?? STATUS_OPTS[0];
  
  const f = (field: string, value: string) => {
    setForm((prev: any) => {
      const next = { ...prev, [field]: value };
      if (field === "hireDate") {
        next.seniorityDate = value;
      }
      return next;
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Mail Önizleme Modalı */}
      {previewEmail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 bg-emerald-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <PlayCircle className="w-6 h-6" />
                <div>
                  <h2 className="text-xl font-black">Süreç Başlatıldı!</h2>
                  <p className="text-xs text-emerald-100">İlk bildirim e-postası (Önizleme)</p>
                </div>
              </div>
              <button onClick={() => setPreviewEmail(null)} className="p-2 hover:bg-white/10 rounded-full">
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-8 space-y-4">
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ALICI</label>
                  <p className="text-sm font-bold text-slate-700">{previewEmail.to}</p>
               </div>
               <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">KONU</label>
                  <p className="text-sm font-bold text-slate-700">{previewEmail.subject}</p>
               </div>
               <div className="pt-4 border-t border-slate-100">
                  <div 
                    className="bg-slate-50 rounded-2xl p-6 border border-slate-100 text-sm"
                    dangerouslySetInnerHTML={{ __html: previewEmail.body }}
                  />
               </div>
            </div>
            <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex items-center justify-center">
               <button 
                 onClick={() => setPreviewEmail(null)}
                 className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-black transition-all"
               >
                 ANLADIM, KAPAT
               </button>
            </div>
          </div>
        </div>
      )}

      {/* Başlık */}
      <div className="flex items-center gap-3">
        <Link href="/panel/employees" className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors text-slate-500">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900">Personel Detayı</h1>
          <p className="text-slate-400 text-xs">Personelin bilgilerini görüntüleyin ve düzenleyin</p>
        </div>
        <div className="ml-auto flex gap-2">
           {canEdit && (
             <Link 
               href="/panel/employees/settings" 
               className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl font-black text-[10px] text-slate-600 hover:bg-slate-50 transition-all uppercase italic"
             >
               <Shield className="w-3.5 h-3.5" /> Modül Ayarları
             </Link>
           )}
           <button 
             onClick={() => setShowCV(true)}
             className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl font-black text-[10px] text-slate-600 hover:bg-slate-50 transition-all uppercase italic"
           >
             <Share2 className="w-3.5 h-3.5" /> İndir / Paylaş
           </button>
        </div>
      </div>

      {/* Profil Kartı */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 h-24 relative">
          <div className="absolute bottom-0 left-6 translate-y-1/2">
            <Avatar name={fullName} size="lg" photoUrl={employee.photoUrl} />
          </div>
          <div className="absolute top-4 right-4 flex gap-2">
            <span className={clsx("px-3 py-1 rounded-full text-xs font-bold", status.color)}>
              {status.label}
            </span>
            {saved && (
              <span className="px-3 py-1 bg-green-500 text-white rounded-full text-xs font-bold flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> Kaydedildi
              </span>
            )}
          </div>
        </div>
        <div className="pt-10 pb-5 px-6">
          <h2 className="text-2xl font-black text-slate-900">{fullName}</h2>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            {employee.title && <span className="text-slate-500 text-sm">{employee.title}</span>}
            {employee.department && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-blue-600 text-sm font-medium">{employee.department}</span>
              </>
            )}
            {employee.tenant && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-slate-400 text-sm flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> {employee.tenant.name}
                </span>
              </>
            )}
          </div>

          {/* Hızlı İletişim */}
          <div className="flex gap-4 mt-4 flex-wrap">
            {employee.email && (
              <a href={`mailto:${employee.email}`} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 transition-colors">
                <Mail className="w-4 h-4" /> {employee.email}
              </a>
            )}
            {employee.phone && (
              <a href={`tel:${employee.phone}`} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 transition-colors">
                <Phone className="w-4 h-4" /> {employee.phone}
              </a>
            )}
          </div>

          {canEdit && (
            <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex-1">
                <h3 className="text-sm font-bold text-slate-800">Personel Hareketleri Modülü</h3>
                <p className="text-xs text-slate-500 mt-0.5">İşe giriş veya çıkış süreçlerini (checklist) başlatın.</p>
              </div>
              <div className="flex items-center gap-3">
                {onboardingStatus && (
                  <Link 
                    href="/panel/onboarding/tracking"
                    className={clsx(
                      "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase italic border transition-all",
                      onboardingStatus.progress === 100 
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100" 
                        : "bg-amber-50 text-amber-600 border-amber-100 hover:bg-amber-100"
                    )}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>EVRAK: %{onboardingStatus.progress}</span>
                  </Link>
                )}
                <button 
                  onClick={handleTriggerWorkflow}
                  disabled={triggeringWorkflow}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl font-medium text-sm transition-colors shrink-0"
                >
                  {triggeringWorkflow ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
                  Süreci Başlat
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* QR Kod ve Kartvizit Bölümü */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="md:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-6 flex items-center gap-6">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 qr-svg-container">
               <QRCodeSVG 
                 value={JSON.stringify({
                   ...(qrConfig.name ? { n: fullName } : {}),
                   ...(qrConfig.email ? { e: employee.email } : {}),
                   ...(qrConfig.phone ? { p: employee.phone } : {}),
                   ...(qrConfig.title ? { t: employee.title } : {}),
                   ...(qrConfig.company ? { c: employee.tenant?.name } : {})
                 })} 
                 size={120} 
                 level="H"
               />
            </div>
            <div className="flex-1">
               <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 uppercase italic">Dijital Kartvizit (QR)</h3>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => {
                        const svg = document.querySelector(".qr-svg-container svg");
                        if (!svg) return;
                        const svgData = new XMLSerializer().serializeToString(svg);
                        const canvas = document.createElement("canvas");
                        const ctx = canvas.getContext("2d");
                        const img = new Image();
                        img.onload = () => {
                          canvas.width = img.width;
                          canvas.height = img.height;
                          ctx?.drawImage(img, 0, 0);
                          const pngFile = canvas.toDataURL("image/png");
                          const downloadLink = document.createElement("a");
                          downloadLink.download = `${fullName}_QR.png`;
                          downloadLink.href = pngFile;
                          downloadLink.click();
                        };
                        img.src = "data:image/svg+xml;base64," + btoa(svgData);
                      }}
                      title="QR İndir"
                      className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-emerald-600 transition-all border border-transparent hover:border-slate-100"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    {canEdit && (
                      <button 
                        onClick={() => setShowQRSettings(true)}
                        className="p-2 hover:bg-slate-50 rounded-xl text-slate-400 hover:text-blue-600 transition-all border border-transparent hover:border-slate-100"
                      >
                        <Settings className="w-4 h-4" />
                      </button>
                    )}
                  </div>
               </div>
               <p className="text-[10px] text-slate-500 font-bold uppercase mt-1 leading-relaxed">
                  Bu QR kod personelin güncel iletişim bilgilerini içerir. {canEdit ? "Yönetici olarak paylaşılan verileri aşağıdan değiştirebilirsiniz." : "Kişisel profiliniz için bu bilgileri yöneticiniz düzenleyebilir."}
               </p>
               <div className="flex flex-wrap gap-1.5 mt-4">
                  {Object.entries(qrConfig).filter(([_, v]) => v).map(([k]) => (
                    <span key={k} className="px-2 py-1 bg-blue-50 text-blue-600 rounded-lg text-[9px] font-black uppercase">{k === 'name' ? 'Ad Soyad' : k === 'phone' ? 'Telefon' : k === 'email' ? 'E-posta' : k === 'title' ? 'Ünvan' : 'Şirket'}</span>
                  ))}
               </div>
            </div>
         </div>
         
         <div className="bg-gradient-to-br from-slate-900 to-black rounded-2xl p-6 text-white shadow-xl flex flex-col justify-between relative overflow-hidden group">
            <QrCode className="absolute -right-4 -top-4 w-24 h-24 text-white/5 rotate-12" />
            <div>
               <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">System ID</p>
               <p className="text-xl font-black italic">#{employee.systemCode || 'N/A'}</p>
            </div>
            <div className="mt-4">
               <p className="text-[10px] font-black uppercase text-slate-500">Global Passport</p>
               <div className="flex items-center gap-2 mt-1">
                  <div className="h-1 flex-1 bg-white/10 rounded-full overflow-hidden">
                     <div className="h-full bg-blue-500 w-2/3"></div>
                  </div>
                  <span className="text-[9px] font-black">VALID</span>
               </div>
            </div>
         </div>
      </div>


      {/* Tabs */}
      <div className="flex border-b border-gray-100 gap-8">
        <button 
          onClick={() => setActiveTab("info")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            activeTab === "info" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Genel Bilgiler
          {activeTab === "info" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
        <button 
          onClick={() => setActiveTab("team")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            activeTab === "team" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Ekibim / Bağlı Kişiler
          {activeTab === "team" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
        <button 
          onClick={() => setActiveTab("docs")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            activeTab === "docs" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Belgeler
          {activeTab === "docs" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
        <button 
          onClick={() => setActiveTab("timeline")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            activeTab === "timeline" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Tarihçe (Timeline)
          {activeTab === "timeline" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
      </div>

      {activeTab === "info" && (
        <>
          {/* Düzenleme Kartı */}
      {canEdit && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-slate-800">Bilgiler</h3>
            <div className="flex gap-2">
              {editing ? (
                <>
                  <button onClick={() => { setEditing(false); if (employee) setForm(employee); }} className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 text-slate-600 rounded-xl text-sm hover:bg-gray-50 transition-colors">

                    <X className="w-3.5 h-3.5" /> İptal
                  </button>
                  <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-sm hover:bg-blue-700 transition-colors disabled:opacity-60">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Kaydet
                  </button>
                </>
              ) : (
                <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 text-slate-600 rounded-xl text-sm hover:bg-gray-50 transition-colors">
                  <Edit2 className="w-3.5 h-3.5" /> Düzenle
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: "firstName", label: "Ad", type: "text" },
              { key: "lastName", label: "Soyad", type: "text" },
              { key: "phone", label: "Telefon", type: "tel" },
              { key: "nationalId", label: "TC Kimlik No", type: "text" },
            ].map(({ key, label, type }) => (
              <div key={key}>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">{label}</label>
                {editing ? (
                  <input type={type} value={(form as any)[key] ?? ""} onChange={(e) => f(key, e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                ) : (
                  <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl">{(employee as any)[key] ?? "—"}</p>
                )}
              </div>
            ))}

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Departman</label>
              {editing ? (
                <select value={form.department ?? ""} onChange={(e) => f("department", e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Seçin...</option>
                  {departments.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              ) : (
                <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl">{employee?.department ?? "—"}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Ünvan</label>
              {editing ? (
                <select value={form.title ?? ""} onChange={(e) => f("title", e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Seçin...</option>
                  {titles.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              ) : (
                <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl">{employee?.title ?? "—"}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Durum</label>
              {editing ? (
                <select value={form.employmentStatus ?? "ACTIVE"} onChange={(e) => f("employmentStatus", e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              ) : (
                <p className={clsx("text-sm py-2.5 px-4 rounded-xl font-medium", status.color)}>{status.label}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">İşe Giriş Tarihi</label>
              {editing ? (
                <input type="date" value={form.hireDate ? new Date(form.hireDate as any).toISOString().split('T')[0] : ""} onChange={(e) => f("hireDate", e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              ) : (
                <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl">{employee?.hireDate ? new Date(employee.hireDate as any).toLocaleDateString("tr-TR") : "—"}</p>
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Kıdeme Esas Giriş Tarihi</label>
              {editing ? (
                <input 
                  type="date" 
                  value={form.seniorityDate ? new Date(form.seniorityDate as any).toISOString().split('T')[0] : ""} 
                  onChange={(e) => f("seniorityDate", e.target.value)}
                  disabled={!(session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "COMPANY_ADMIN")}
                  className={clsx(
                    "w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500",
                    !(session?.user?.role === "SUPER_ADMIN" || session?.user?.role === "COMPANY_ADMIN") && "bg-gray-100 cursor-not-allowed"
                  )} 
                />
              ) : (
                <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl">{employee?.seniorityDate ? new Date(employee.seniorityDate as any).toLocaleDateString("tr-TR") : "—"}</p>
              )}
            </div>

              <div className="md:col-span-2">
               <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1 block">Fotoğraf URL</label>
               {editing ? (
                 <input type="url" value={form.photoUrl ?? ""} onChange={(e) => f("photoUrl", e.target.value)}
                   placeholder="https://images.unsplash.com/..." className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
               ) : (
                 <p className="text-slate-800 text-sm py-2.5 px-4 bg-gray-50 rounded-xl font-mono truncate">{employee?.photoUrl ?? "—"}</p>
               )}
             </div>
           </div>

           {/* Özel Alanlar */}
           <div className="mt-8">
              <h4 className="text-sm font-black text-slate-800 uppercase italic mb-4">Özel Veri Alanları</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(employee || {}).filter(([k]) => k.startsWith("custom_")).map(([key, val]) => (
                  <div key={key}>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">
                      {key.replace("custom_", "").replace(/_/g, " ")}
                    </label>
                    {editing ? (
                      <input 
                        type="text" 
                        value={(form as any)[key] ?? ""} 
                        onChange={(e) => f(key, e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                      />
                    ) : (
                      <p className="text-slate-800 text-sm py-2.5 px-4 bg-slate-50 rounded-xl font-bold">{val as string || "—"}</p>
                    )}
                  </div>
                ))}
                {editing && (
                  <div className="md:col-span-2 p-4 bg-blue-50 rounded-2xl border border-blue-100 mt-2">
                    <p className="text-[10px] text-blue-600 font-bold uppercase italic">
                      💡 Yeni özel alan tanımlamak için modül ayarlarını kullanabilirsiniz.
                    </p>
                  </div>
                )}
              </div>
           </div>
         </div>
       )}
        </>
      )}

       {activeTab === "team" && (
         <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
               <h3 className="text-sm font-black text-slate-900 uppercase italic mb-6">Yöneticiler</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">1. Yönetici</label>
                     {employee.reportingManager ? (
                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                           <Avatar name={`${employee.reportingManager.firstName} ${employee.reportingManager.lastName}`} size="md" />
                           <div>
                              <p className="text-sm font-bold text-slate-900">{employee.reportingManager.firstName} {employee.reportingManager.lastName}</p>
                              <p className="text-[10px] text-slate-500 font-bold uppercase">Direkt Yönetici</p>
                           </div>
                        </div>
                     ) : <p className="text-xs text-slate-400 italic">Atanmamış</p>}
                  </div>
                  <div>
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">2. Yönetici</label>
                     {employee.firstManager ? (
                        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-100">
                           <Avatar name={`${employee.firstManager.firstName} ${employee.firstManager.lastName}`} size="md" />
                           <div>
                              <p className="text-sm font-bold text-slate-900">{employee.firstManager.firstName} {employee.firstManager.lastName}</p>
                              <p className="text-[10px] text-slate-500 font-bold uppercase">Fonksiyonel Yönetici</p>
                           </div>
                        </div>
                     ) : <p className="text-xs text-slate-400 italic">Atanmamış</p>}
                  </div>
               </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
               <h3 className="text-sm font-black text-slate-900 uppercase italic mb-6">Bağlı Çalışanlar (Subordinates)</h3>
               {[...(employee.subordinates1 || []), ...(employee.subordinates2 || [])].length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {[...(employee.subordinates1 || []), ...(employee.subordinates2 || [])].map((sub: any, idx: number) => (
                        <div key={sub.id + idx} className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all">
                           <Avatar name={`${sub.firstName} ${sub.lastName}`} size="md" photoUrl={sub.photoUrl} />
                           <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{sub.firstName} {sub.lastName}</p>
                              <p className="text-[10px] text-slate-500 font-bold uppercase truncate">{sub.title || 'Personel'}</p>
                           </div>
                           <Link href={`/panel/employees/${sub.id}`} className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors">
                              <ArrowLeft className="w-4 h-4 rotate-180" />
                           </Link>
                        </div>
                     ))}
                  </div>
               ) : (
                  <div className="text-center py-8">
                     <Users className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                     <p className="text-[10px] text-slate-400 font-bold uppercase">Bu personele bağlı çalışan bulunmuyor.</p>
                  </div>
               )}
            </div>
         </div>
       )}

       {activeTab === "docs" && (
         <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                     <h3 className="text-sm font-black text-slate-900 uppercase italic">Dijital Özlük Dosyası</h3>
                     <p className="text-[9px] text-slate-400 font-bold uppercase mt-0.5">Sistemdeki tüm dijital arşiv belgeleri</p>
                  </div>
                  <div className="flex items-center gap-3">
                     <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          placeholder="Belge ara..." 
                          value={docSearch}
                          onChange={(e) => setDocSearch(e.target.value)}
                          className="pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none w-48"
                        />
                     </div>
                     <button className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl font-bold text-xs hover:bg-black transition-all">
                        <Download className="w-3.5 h-3.5" /> Belge Yükle
                     </button>
                  </div>
               </div>
               
               {employee.documents && employee.documents.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     {employee.documents.filter(d => d.name.toLowerCase().includes(docSearch.toLowerCase())).map((doc: any) => {
                        const isExpired = doc.expiryDate && new Date(doc.expiryDate) < new Date();
                        const isNearExpiry = doc.expiryDate && !isExpired && new Date(doc.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
                        
                        return (
                          <div key={doc.id} className={clsx(
                             "flex items-center gap-4 p-4 border rounded-2xl hover:bg-slate-50 transition-all group relative",
                             isExpired ? "border-red-100 bg-red-50/10" : isNearExpiry ? "border-amber-100 bg-amber-50/10" : "border-slate-100"
                          )}>
                             <div className={clsx(
                                "w-12 h-12 rounded-xl flex items-center justify-center shrink-0",
                                isExpired ? "bg-red-100 text-red-600" : isNearExpiry ? "bg-amber-100 text-amber-600" : "bg-blue-50 text-blue-600"
                             )}>
                                <FileText className="w-6 h-6" />
                             </div>
                             <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-slate-900 truncate">{doc.name}</p>
                                <div className="flex items-center gap-2">
                                   <p className="text-[10px] text-slate-500 font-bold uppercase">{doc.type}</p>
                                   {doc.expiryDate && (
                                      <>
                                         <span className="text-slate-300">·</span>
                                         <p className={clsx("text-[10px] font-black uppercase flex items-center gap-1", isExpired ? "text-red-600" : isNearExpiry ? "text-amber-600" : "text-slate-400")}>
                                            <Calendar className="w-3 h-3" />
                                            {new Date(doc.expiryDate).toLocaleDateString("tr-TR")}
                                         </p>
                                      </>
                                   )}
                                </div>
                             </div>
                             <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all">
                                <Download className="w-4 h-4" />
                             </a>
                             {isExpired && <span className="absolute -top-2 -right-2 px-2 py-0.5 bg-red-600 text-white text-[8px] font-black rounded-lg shadow-lg">SÜRESİ DOLDU</span>}
                          </div>
                        );
                     })}
                  </div>
               ) : (
                  <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-[2rem]">
                     <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                     <p className="text-[10px] text-slate-400 font-bold uppercase">Henüz belge yüklenmemiş.</p>
                     <p className="text-[9px] text-slate-300 uppercase mt-1">Diploma, Sertifika, Sözleşme vb. dökümanları burada saklayabilirsiniz.</p>
                  </div>
               )}
            </div>

            {/* Offboarding Checklist (Sadece Pasifse) */}
            {employee.employmentStatus === 'PASSIVE' && (
              <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-8">
                 <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                       <UserX className="w-5 h-5" />
                    </div>
                    <div>
                       <h3 className="text-sm font-black text-slate-900 uppercase italic">İşten Çıkış Kontrol Listesi</h3>
                       <p className="text-[9px] text-slate-400 font-bold uppercase">Offboarding Check-list Otomasyonu</p>
                    </div>
                 </div>
                 
                 <div className="space-y-3">
                    {offboardingChecklist.map((item, idx) => (
                       <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                          <div className="flex items-center gap-3">
                             <div className={clsx(
                                "w-5 h-5 rounded-full border-2 flex items-center justify-center",
                                item.status === 'DONE' ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-300"
                             )}>
                                {item.status === 'DONE' && <CheckCircle className="w-3 h-3" />}
                             </div>
                             <span className={clsx("text-xs font-bold", item.status === 'DONE' ? "text-slate-400 line-through" : "text-slate-700")}>{item.task}</span>
                          </div>
                          {canEdit && (
                             <button className="text-[10px] font-black text-blue-600 hover:underline uppercase italic">
                                Durumu Değiştir
                             </button>
                          )}
                       </div>
                    ))}
                 </div>
              </div>
            )}

            {/* Onboarding Evrakları */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
               <h3 className="text-sm font-black text-slate-900 uppercase italic mb-6">İşe Giriş Evrak Takibi</h3>
               <Link href="/panel/onboarding/tracking" className="block p-6 bg-emerald-50 border border-emerald-100 rounded-[2rem] hover:bg-emerald-100 transition-all group">
                  <div className="flex items-center justify-between">
                     <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-white text-emerald-600 flex items-center justify-center shadow-sm">
                           <CheckCircle className="w-8 h-8" />
                        </div>
                        <div>
                           <p className="text-lg font-black text-emerald-900 uppercase tracking-tight">Onboarding Süreci</p>
                           <p className="text-xs text-emerald-700 font-medium">Yasal evrakların tamamlanma durumu ve takip ekranı.</p>
                        </div>
                     </div>
                     <div className="text-right">
                        <p className="text-3xl font-black text-emerald-600">%{onboardingStatus?.progress || 0}</p>
                        <p className="text-[10px] text-emerald-500 font-bold uppercase">TAMAMLANMA</p>
                     </div>
                  </div>
               </Link>
            </div>
         </div>
       )}

      {activeTab === "timeline" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
           <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                 <Clock className="w-5 h-5" />
              </div>
               <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight italic uppercase">Personel Tarihçesi</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Sistemdeki önemli hareketler ve değişiklikler</p>
               </div>
            </div>

            {/* AI Career Analysis Section */}
            <div className="mb-8 p-6 bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[2rem] text-white shadow-xl shadow-indigo-100 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                  <Layout className="w-24 h-24" />
               </div>
               <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <h4 className="text-lg font-black italic uppercase flex items-center gap-2">
                       <span className="bg-white/20 p-1.5 rounded-lg">✨</span>
                       AI Kariyer Analizi
                    </h4>
                    <p className="text-xs text-indigo-100 font-medium mt-1">Yapay zeka ile personelin gelişimini ve potansiyelini analiz edin.</p>
                  </div>
                  <button 
                    onClick={async () => {
                      toast.promise(
                        async () => {
                          const res = await fetch(`/api/employees/${id}/ai-summary`);
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error);
                          setAiAnalysis(data);
                          return data;
                        },
                        {
                          loading: 'Analiz yapılıyor...',
                          success: 'Analiz tamamlandı!',
                          error: (err: any) => err.message
                        }
                      );
                    }}
                    className="px-8 py-4 bg-white text-indigo-600 rounded-2xl text-xs font-black uppercase italic hover:bg-indigo-50 transition-all shadow-lg"
                  >
                    ANALİZİ BAŞLAT
                  </button>
               </div>

               {aiAnalysis && (
                 <div className="mt-8 pt-8 border-t border-white/10 space-y-6 animate-in fade-in slide-in-from-top-4 duration-500">
                    <div className="bg-white/10 p-6 rounded-2xl backdrop-blur-sm border border-white/10">
                       <p className="text-[10px] font-black uppercase tracking-widest mb-2 opacity-60">ÖZET DEĞERLENDİRME</p>
                       <p className="text-sm leading-relaxed">{aiAnalysis.summary}</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                       {aiAnalysis.suggestions.map((s: string, i: number) => (
                         <div key={i} className="bg-white/5 p-4 rounded-xl border border-white/5 hover:bg-white/10 transition-all">
                            <p className="text-[10px] font-black uppercase tracking-widest mb-2 opacity-60">ÖNERİ {i+1}</p>
                            <p className="text-[11px] leading-relaxed italic">"{s}"</p>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>

            {timelineLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              </div>
           ) : timelineData.length === 0 ? (
             <p className="text-sm text-slate-500">Henüz kaydedilmiş bir hareket bulunmuyor.</p>
           ) : (
             <div className="relative pl-6 border-l-2 border-slate-100 space-y-8">
                {timelineData.map((item, idx) => (
                  <div key={item.id + idx} className="relative">
                     <div className={`absolute -left-[31px] ${item.color} w-4 h-4 rounded-full border-4 border-white`}></div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-slate-400 uppercase">
                          {new Date(item.date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </p>
                        {item.isTemporary && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-black rounded-md uppercase tracking-wider">GEÇİCİ GÖREV</span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm mt-1 flex items-center gap-2">
                        {item.title}
                        {item.returnDate && <span className="text-[10px] text-slate-400 font-medium">(Bitiş: {new Date(item.returnDate).toLocaleDateString("tr-TR")})</span>}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">{item.description}</p>
                      
                      {/* Görev Tanımı Kıyası */}
                      {(item.jobDescriptionOld || item.jobDescriptionNew) && (
                        <div className="mt-3 grid grid-cols-2 gap-4">
                           <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <p className="text-[9px] font-black text-slate-400 uppercase mb-1">Eski Görev Tanımı</p>
                              <p className="text-[11px] text-slate-600 line-clamp-3">{item.jobDescriptionOld || "Tanım belirtilmemiş"}</p>
                           </div>
                           <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                              <p className="text-[9px] font-black text-blue-400 uppercase mb-1">Yeni Görev Tanımı</p>
                              <p className="text-[11px] text-slate-700 font-medium line-clamp-3">{item.jobDescriptionNew || "Tanım belirtilmemiş"}</p>
                           </div>
                        </div>
                      )}
                  </div>
                ))}
             </div>
           )}
        </div>
      )}

      {/* CV Preview Modal */}
      {showCV && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
           <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowCV(false)} />
           <div className="relative w-full max-w-5xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[95vh] z-10">
              <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-white shrink-0 no-print">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                       <FileText className="w-5 h-5" />
                    </div>
                    <div>
                       <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">Personel Özet Kartı (CV)</h2>
                       <p className="text-[10px] text-slate-400 font-bold uppercase">Yazdırılabilir profesyonel görünüm</p>
                    </div>
                 </div>
                 <div className="flex items-center gap-3">
                    <button 
                      onClick={() => window.print()}
                      className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 uppercase italic"
                    >
                      <Printer className="w-4 h-4" /> Yazdır / PDF
                    </button>
                    <button onClick={() => setShowCV(false)} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                       <X className="w-5 h-5" />
                    </button>
                 </div>
              </div>
              <div className="flex-1 overflow-y-auto p-8 bg-slate-100/50 custom-scrollbar">
                 <EmployeeCV employee={employee} />
              </div>
           </div>
        </div>
      )}

      {/* QR Settings Modal */}
      {showQRSettings && (
         <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowQRSettings(false)} />
            <div className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden z-10">
               <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <QrCode className="w-6 h-6 text-blue-600" />
                     <h3 className="text-lg font-black italic uppercase">QR Kod Ayarları</h3>
                  </div>
                  <button onClick={() => setShowQRSettings(false)} className="p-2 hover:bg-slate-50 rounded-full">
                     <X className="w-5 h-5 text-slate-400" />
                  </button>
               </div>
               <div className="p-8 space-y-4">
                  <p className="text-xs font-bold text-slate-500 uppercase italic">Paylaşılacak veri alanlarını seçin:</p>
                  {[
                    { id: 'name', label: 'Ad Soyad' },
                    { id: 'email', label: 'E-posta Adresi' },
                    { id: 'phone', label: 'Telefon Numarası' },
                    { id: 'title', label: 'Ünvan' },
                    { id: 'company', label: 'Şirket Bilgisi' }
                  ].map(item => (
                    <label key={item.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl cursor-pointer hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200">
                       <span className="text-sm font-bold text-slate-700">{item.label}</span>
                       <input 
                         type="checkbox" 
                         checked={(qrConfig as any)[item.id]} 
                         onChange={(e) => setQrConfig((prev: any) => ({ ...prev, [item.id]: e.target.checked }))}
                         className="w-5 h-5 rounded-lg text-blue-600 focus:ring-blue-500 border-slate-300"
                       />
                    </label>
                  ))}
               </div>
               <div className="px-8 py-6 bg-slate-50 border-t border-slate-50 flex gap-3">
                  <button onClick={() => setShowQRSettings(false)} className="flex-1 py-4 border border-slate-200 rounded-2xl font-black text-xs uppercase italic hover:bg-white transition-all">İptal</button>
                  <button 
                    onClick={async () => {
                      setSaving(true);
                      await fetch(`/api/employees/${id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ qrDataConfigJson: qrConfig })
                      });
                      setSaving(false);
                      setShowQRSettings(false);
                      setSaved(true);
                      setTimeout(() => setSaved(false), 2000);
                    }}
                    className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase italic hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                  >
                    AYARLARI KAYDET
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
}
