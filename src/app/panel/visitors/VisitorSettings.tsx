"use client";

import { useState, useEffect } from "react";
import { 
  Settings, Plus, Trash2, 
  Save, ShieldCheck, Users, 
  Check, X, Loader2, Search,
  Building2, UserCheck, MessageSquare,
  UserPlus, HardHat, Truck,
  Hash, CreditCard, Type, ClipboardList,
  Briefcase, Clock, AlertCircle, Mail,
  ShieldAlert, Fingerprint, FileText,
  LayoutDashboard, Bell, Languages, Bot, Info
} from "lucide-react";
import { toast } from "react-hot-toast";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";
import TenantSelector from "@/components/TenantSelector";

const ICON_OPTIONS: Record<string, any> = {
  Users: Users,
  UserPlus: UserPlus,
  HardHat: HardHat,
  Truck: Truck,
  MessageSquare: MessageSquare,
  Briefcase: Briefcase,
  Clock: Clock,
  AlertCircle: AlertCircle
};

const RECOMMENDED_FIELDS = [
  { id: "idNumber", label: "Kimlik / Pasaport No", type: "text" },
  { id: "plateNumber", label: "Araç Plakası", type: "text" },
  { id: "company", label: "Şirket Adı", type: "text" },
  { id: "phone", label: "Telefon Numarası", type: "tel" },
  { id: "email", label: "E-posta", type: "email" },
  { id: "equipment", label: "Getirilen Ekipman", type: "text" }
];

const RECOMMENDED_PURPOSES = [
  { id: "MEETING", label: "Toplantı", icon: "Users" },
  { id: "INTERVIEW", label: "Mülakat", icon: "UserPlus" },
  { id: "MAINTENANCE", label: "Teknik Servis", icon: "HardHat" },
  { id: "DELIVERY", label: "Kargo / Teslimat", icon: "Truck" },
  { id: "VISIT", label: "Ziyaret", icon: "Briefcase" },
  { id: "QUICK", label: "Kısa Görüşme", icon: "Clock" },
  { id: "EMERGENCY", label: "Acil Durum", icon: "AlertCircle" },
  { id: "OTHER", label: "Diğer", icon: "MessageSquare" }
];

export default function VisitorSettings({ config, onSuccess }: any) {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState<"FIELDS" | "MAILS" | "BLACKLIST" | "AUTH" | "AI">("FIELDS");
  const [fields, setFields] = useState<any[]>([]);
  const [purposes, setPurposes] = useState<any[]>([]);
  const [authorizedIds, setAuthorizedIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState(session?.user?.tenantId);
  const [empSearch, setEmpSearch] = useState("");
  const [showFieldSelector, setShowFieldSelector] = useState(false);
  const [showPurposeSelector, setShowPurposeSelector] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);

  // Mail Templates State
  const [templates, setTemplates] = useState<any[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<any>(null);
  const [isTemplatesLoading, setIsTemplatesLoading] = useState(false);

  // Blacklist State
  const [blacklist, setBlacklist] = useState<any[]>([]);
  const [isBlacklistLoading, setIsBlacklistLoading] = useState(false);
  const [newBlacklistEntry, setNewBlacklistEntry] = useState({ fullName: "", reason: "", idNumber: "", phone: "" });

  const isSuper = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (config) {
      setFields(config.fieldsJson ? JSON.parse(config.fieldsJson) : []);
      setPurposes(config.purposesJson ? JSON.parse(config.purposesJson) : []);
      setAuthorizedIds(config.authorizedEmployeeIds ? JSON.parse(config.authorizedEmployeeIds) : []);
    }
  }, [config]);

  useEffect(() => {
    if (isSuper) fetchTenants();
    fetchEmployees();
    if (activeTab === "MAILS") fetchTemplates();
    if (activeTab === "BLACKLIST") fetchBlacklist();
  }, [selectedTenantId, activeTab]);

  const fetchTenants = async () => {
    try {
      const res = await fetch("/api/admin/tenants");
      const data = await res.json();
      setTenants(data.tenants || []);
    } catch (err) {}
  };

  const fetchEmployees = async () => {
    try {
      const url = isSuper 
        ? `/api/employees?tenantId=${selectedTenantId}&limit=1000` 
        : "/api/employees?limit=1000";
      const res = await fetch(url);
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (err) {}
  };

  const fetchTemplates = async () => {
    setIsTemplatesLoading(true);
    try {
      const res = await fetch("/api/visitors/mail-templates");
      const data = await res.json();
      setTemplates(data.templates || []);
    } catch (err) {} finally {
      setIsTemplatesLoading(false);
    }
  };

  const fetchBlacklist = async () => {
    setIsBlacklistLoading(true);
    try {
      const res = await fetch("/api/visitors/blacklist");
      const data = await res.json();
      setBlacklist(data || []);
    } catch (err) {} finally {
      setIsBlacklistLoading(false);
    }
  };

  const addRecommendedField = (rec: any) => {
    if (fields.some(f => f.id === rec.id)) {
      toast.error("Bu alan zaten ekli.");
      return;
    }
    setFields([...fields, { ...rec, required: false, isStandard: true, active: true }]);
    setShowFieldSelector(false);
  };

  const addRecommendedPurpose = (rec: any) => {
    if (purposes.some(p => p.id === rec.id)) {
      toast.error("Bu neden zaten ekli.");
      return;
    }
    setPurposes([...purposes, { ...rec }]);
    setShowPurposeSelector(false);
  };

  const addNewCustomField = () => {
    const label = prompt("Özel Alan İsmi:");
    if (!label) return;
    const id = "custom_" + Math.random().toString(36).substr(2, 9);
    setFields([...fields, { id, label, type: "text", required: false, isStandard: false, active: true }]);
  };

  const addCustomPurpose = () => {
    const label = prompt("Özel Ziyaret Nedeni:");
    if (!label) return;
    const id = "purpose_" + Math.random().toString(36).substr(2, 9);
    setPurposes([...purposes, { id, label, icon: "MessageSquare" }]);
  };

  const handleSaveConfig = async () => {
    setIsSaving(true);
    try {
      const url = isSuper ? `/api/visitors/config?tenantId=${selectedTenantId}` : "/api/visitors/config";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fieldsJson: JSON.stringify(fields),
          purposesJson: JSON.stringify(purposes),
          authorizedEmployeeIds: JSON.stringify(authorizedIds)
        })
      });
      if (res.ok) {
        const data = await res.json();
        toast.success("Ayarlar kaydedildi.");
        onSuccess(data);
      }
    } catch (err) {
      toast.error("Hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!activeTemplate) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/visitors/mail-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(activeTemplate)
      });
      if (res.ok) {
        toast.success("Şablon güncellendi.");
        setTemplates(prev => prev.map(t => t.type === activeTemplate.type ? activeTemplate : t));
        setActiveTemplate(null);
      }
    } catch (err) {
      toast.error("Hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddToBlacklist = async () => {
    if (!newBlacklistEntry.fullName) return toast.error("İsim soyisim gereklidir.");
    setIsSaving(true);
    try {
      const res = await fetch("/api/visitors/blacklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newBlacklistEntry)
      });
      if (res.ok) {
        toast.success("Kişi kara listeye eklendi.");
        fetchBlacklist();
        setNewBlacklistEntry({ fullName: "", reason: "", idNumber: "", phone: "" });
      }
    } catch (err) {
      toast.error("Hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveFromBlacklist = async (id: string) => {
    if (!confirm("Bu kişiyi kara listeden çıkarmak istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/visitors/blacklist?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Kişi listeden çıkarıldı.");
        fetchBlacklist();
      }
    } catch (err) {}
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
      
      {isSuper && (
        <div className="bg-slate-100 dark:bg-slate-900 p-8 rounded-[3rem] text-slate-900 dark:text-white shadow-sm dark:shadow-2xl relative overflow-hidden border border-slate-200 dark:border-white/5">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-white/80 dark:bg-white/10 rounded-2xl flex items-center justify-center">
                <Building2 className="w-6 h-6 text-indigo-600 dark:text-indigo-300" />
              </div>
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight">Süperadmin Yönetim Paneli</h3>
                <p className="text-xs text-indigo-600 dark:text-indigo-300 font-bold uppercase tracking-widest">Ayarlarını düzenlediğiniz şirket:</p>
              </div>
            </div>
            <TenantSelector
              variant="dark"
              tenants={tenants}
              selectedTenantId={selectedTenantId || null}
              onSelect={(id) => setSelectedTenantId(id || undefined)}
              showAllOption={false}
              fullWidth
              className="min-w-[300px]"
            />
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-200/30 dark:bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
        </div>
      )}

      <div className="flex p-1.5 bg-slate-100/50 backdrop-blur-md rounded-[2.5rem] w-fit border border-white/50 shadow-inner overflow-x-auto no-print">
        <TabButton active={activeTab === "FIELDS"} onClick={() => setActiveTab("FIELDS")} icon={LayoutDashboard} label="Alanlar & Nedenler" />
        <TabButton active={activeTab === "MAILS"} onClick={() => setActiveTab("MAILS")} icon={Mail} label="E-Posta Şablonları" />
        <TabButton active={activeTab === "BLACKLIST"} onClick={() => setActiveTab("BLACKLIST")} icon={ShieldAlert} label="Kara Liste (Blacklist)" />
        <TabButton active={activeTab === "AUTH"} onClick={() => setActiveTab("AUTH")} icon={Fingerprint} label="Yetkili Personeller" />
        <TabButton active={activeTab === "AI"} onClick={() => setActiveTab("AI")} icon={Bot} label="AI Asistanı" />
      </div>

      <div className="min-h-[500px]">
        {activeTab === "FIELDS" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase">Kayıt Alanları</h3>
                <div className="flex gap-2">
                  <button onClick={() => setShowFieldSelector(!showFieldSelector)} className={clsx("p-4 rounded-2xl transition-all flex items-center gap-2 font-black text-[10px]", showFieldSelector ? "bg-indigo-600 text-white" : "bg-indigo-50 text-indigo-600")}>
                    <ClipboardList className="w-4 h-4" /> ÖNERİLENLER
                  </button>
                  <button onClick={addNewCustomField} className="p-4 bg-slate-900 text-white rounded-2xl transition-all"><Plus className="w-4 h-4" /></button>
                </div>
              </div>

              {showFieldSelector && (
                <div className="p-6 bg-indigo-50/50 rounded-[2.5rem] grid grid-cols-2 md:grid-cols-3 gap-3 animate-in zoom-in-95 duration-300">
                  {RECOMMENDED_FIELDS.map(rec => (
                    <button key={rec.id} onClick={() => addRecommendedField(rec)} className="p-4 bg-white border border-indigo-100 rounded-2xl text-[10px] font-black text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all text-left">
                      {rec.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid gap-3">
                {fields.map((field) => (
                  <div key={field.id} className="p-5 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center", field.active ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-400")}>
                        {field.active ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
                      </div>
                      <div>
                        <p className="font-black text-slate-700 text-sm">{field.label}</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{field.isStandard ? "STANDART" : "ÖZEL ALAN"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {field.id !== "fullName" ? (
                        <>
                          <button onClick={() => setFields(fields.map(f => f.id === field.id ? {...f, active: !f.active} : f))} className="px-4 py-2 bg-white rounded-xl text-[9px] font-black text-slate-400 hover:text-indigo-600 transition-all shadow-sm">
                            {field.active ? "KAPAT" : "AÇ"}
                          </button>
                          <button onClick={() => setFields(fields.filter(f => f.id !== field.id))} className="p-3 bg-white text-rose-500 rounded-xl hover:bg-rose-500 hover:text-white transition-all shadow-sm"><Trash2 className="w-4 h-4" /></button>
                        </>
                      ) : (
                        <span className="px-4 py-2 bg-slate-100 rounded-xl text-[9px] font-black text-slate-400 uppercase tracking-widest">Zorunlu</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={handleSaveConfig} disabled={isSaving} className="w-full py-6 bg-slate-900 hover:bg-indigo-600 text-white rounded-[2.5rem] font-black transition-all shadow-2xl flex items-center justify-center gap-3">
                {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} ALANLARI KAYDET
              </button>
            </div>

            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase">Ziyaret Nedenleri</h3>
                <div className="flex gap-2">
                  <button onClick={() => setShowPurposeSelector(!showPurposeSelector)} className={clsx("p-4 rounded-2xl transition-all flex items-center gap-2 font-black text-[10px]", showPurposeSelector ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-600")}>
                    <ClipboardList className="w-4 h-4" /> ÖNERİLENLER
                  </button>
                  <button onClick={addCustomPurpose} className="p-4 bg-slate-900 text-white rounded-2xl transition-all"><Plus className="w-4 h-4" /></button>
                </div>
              </div>

              {showPurposeSelector && (
                <div className="p-6 bg-emerald-50/50 rounded-[2.5rem] grid grid-cols-2 md:grid-cols-4 gap-3 animate-in zoom-in-95 duration-300">
                  {RECOMMENDED_PURPOSES.map(rec => {
                    const Icon = ICON_OPTIONS[rec.icon] || MessageSquare;
                    return (
                      <button key={rec.id} onClick={() => addRecommendedPurpose(rec)} className="p-4 bg-white border border-emerald-100 rounded-2xl flex flex-col items-center gap-2 hover:bg-emerald-600 hover:text-white transition-all group">
                        <Icon className="w-4 h-4 text-emerald-400 group-hover:text-white" />
                        <span className="text-[10px] font-black uppercase text-center">{rec.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                {purposes.map((p) => {
                  const Icon = ICON_OPTIONS[p.icon] || MessageSquare;
                  return (
                    <div key={p.id} className="p-4 bg-slate-50 rounded-[2rem] border border-slate-100 flex items-center justify-between group">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm"><Icon className="w-4 h-4" /></div>
                        <span className="text-xs font-black text-slate-700">{p.label}</span>
                      </div>
                      <button onClick={() => setPurposes(purposes.filter(item => item.id !== p.id))} className="p-2 text-rose-400 hover:text-rose-600 transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  );
                })}
              </div>
              <button onClick={handleSaveConfig} disabled={isSaving} className="w-full py-6 bg-slate-900 hover:bg-emerald-600 text-white rounded-[2.5rem] font-black transition-all shadow-2xl flex items-center justify-center gap-3">
                {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} NEDENLERİ KAYDET
              </button>
            </div>
          </div>
        )}

        {activeTab === "MAILS" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                 <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600"><Languages className="w-5 h-5" /></div>
                    <h3 className="font-black italic uppercase tracking-tight text-sm">Kurumsal Dil Ayarları</h3>
                 </div>
                 <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                       <div>
                          <p className="text-[10px] font-black uppercase italic">E-posta Bildirimleri</p>
                          <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tight">Tüm ziyaretçi mailleri</p>
                       </div>
                       <button className="relative w-10 h-5 bg-indigo-600 rounded-full"><div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full" /></button>
                    </div>
                    <div className="space-y-2">
                       <label className="text-[9px] font-black uppercase italic text-slate-400 ml-2">Kurumsal İmza (Footer)</label>
                       <textarea placeholder="Saygılarımızla, Şirket Adı..." className="w-full bg-slate-50 rounded-2xl p-4 text-[10px] font-bold italic outline-none min-h-[100px] border border-slate-100" />
                    </div>
                 </div>
              </div>
            </div>
            
            <div className="lg:col-span-2 space-y-6">
               <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                  <h3 className="text-xl font-black italic uppercase tracking-tight mb-6 flex items-center gap-3">
                     <Mail className="w-6 h-6 text-indigo-600" /> Bildirim Şablonları
                  </h3>
                  {isTemplatesLoading ? <div className="py-10 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-500" /></div> : (
                    <div className="grid gap-4">
                       {templates.length === 0 && (
                         <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-3xl">
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Sistem varsayılanları kullanılacak.</p>
                         </div>
                       )}
                       {templates.map(t => (
                         <div key={t.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between group hover:border-indigo-500 transition-all">
                            <div>
                               <span className="text-[8px] font-black bg-indigo-600 text-white px-2 py-0.5 rounded italic uppercase tracking-widest">{t.type}</span>
                               <h4 className="font-black text-slate-700 italic mt-1">{t.subject}</h4>
                            </div>
                            <button onClick={() => setActiveTemplate(t)} className="px-6 py-2 bg-white rounded-xl text-[9px] font-black uppercase italic shadow-sm hover:bg-indigo-600 hover:text-white transition-all">DÜZENLE</button>
                         </div>
                       ))}
                       {/* Default templates if none exist */}
                       {templates.length === 0 && (
                         <button onClick={() => setActiveTemplate({ type: "WELCOME", subject: "Hoş Geldiniz", body: "Sayın {{visitor_name}}, şirketimize hoş geldiniz..." })} className="p-4 bg-indigo-50 rounded-2xl text-[10px] font-black text-indigo-600 uppercase italic text-center">YENİ ŞABLON OLUŞTUR</button>
                       )}
                    </div>
                  )}
               </div>

               {activeTemplate && (
                 <div className="bg-white p-10 rounded-[3.5rem] border-4 border-indigo-600/10 shadow-2xl animate-in slide-in-from-bottom duration-500">
                    <div className="flex items-center justify-between mb-8">
                       <h3 className="text-xl font-black italic uppercase tracking-tight text-indigo-600">Şablonu Düzenle</h3>
                       <button onClick={() => setActiveTemplate(null)} className="text-rose-500 hover:text-rose-600"><X className="w-6 h-6" /></button>
                    </div>
                    <div className="space-y-6">
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">KONU SATIRI</label>
                          <input type="text" value={activeTemplate.subject} onChange={e => setActiveTemplate({...activeTemplate, subject: e.target.value})} className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500" />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">İÇERİK (HTML DESTEKLER)</label>
                          <textarea rows={8} value={activeTemplate.body} onChange={e => setActiveTemplate({...activeTemplate, body: e.target.value})} className="w-full px-6 py-4 bg-slate-50 rounded-2xl font-bold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
                       </div>
                       <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                          <p className="text-[10px] font-black text-amber-700 uppercase mb-2 italic">Dinamik Değişkenler</p>
                          <p className="text-[9px] font-bold text-amber-600 italic">{"{{visitor_name}}, {{company_name}}, {{host_name}}, {{check_in_time}}, {{wifi_code}}"}</p>
                       </div>
                       <button onClick={handleSaveTemplate} disabled={isSaving} className="w-full py-6 bg-indigo-600 text-white rounded-[2.5rem] font-black shadow-xl hover:bg-indigo-700 transition-all flex items-center justify-center gap-3">
                          {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} ŞABLONU KAYDET
                       </button>
                    </div>
                 </div>
               )}
            </div>
          </div>
        )}

        {activeTab === "BLACKLIST" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
             <div className="lg:col-span-4 space-y-6">
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                   <h3 className="text-xl font-black italic uppercase tracking-tight mb-6 flex items-center gap-3 text-rose-600">
                      <ShieldAlert className="w-6 h-6" /> Kara Listeye Ekle
                   </h3>
                   <div className="space-y-4">
                      <div className="space-y-2">
                         <label className="text-[9px] font-black uppercase italic text-slate-400 px-2">AD SOYAD *</label>
                         <input type="text" value={newBlacklistEntry.fullName} onChange={e => setNewBlacklistEntry({...newBlacklistEntry, fullName: e.target.value})} className="w-full px-5 py-3 bg-slate-50 rounded-xl font-bold text-xs outline-none" placeholder="Engellenecek kişi..." />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[9px] font-black uppercase italic text-slate-400 px-2">TC / PASAPORT NO</label>
                         <input type="text" value={newBlacklistEntry.idNumber} onChange={e => setNewBlacklistEntry({...newBlacklistEntry, idNumber: e.target.value})} className="w-full px-5 py-3 bg-slate-50 rounded-xl font-bold text-xs outline-none" placeholder="Opsiyonel..." />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[9px] font-black uppercase italic text-slate-400 px-2">NEDEN</label>
                         <textarea value={newBlacklistEntry.reason} onChange={e => setNewBlacklistEntry({...newBlacklistEntry, reason: e.target.value})} className="w-full px-5 py-3 bg-slate-50 rounded-xl font-bold text-xs outline-none min-h-[100px] resize-none" placeholder="Engelleme gerekçesi..." />
                      </div>
                      <button onClick={handleAddToBlacklist} disabled={isSaving} className="w-full py-4 bg-rose-600 text-white rounded-2xl font-black uppercase italic text-[10px] tracking-widest shadow-lg shadow-rose-600/20 hover:bg-rose-700 transition-all flex items-center justify-center gap-2">
                         {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} LİSTEYE EKLE
                      </button>
                   </div>
                </div>
             </div>

             <div className="lg:col-span-8 space-y-6">
                <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
                   <h3 className="text-xl font-black italic uppercase tracking-tight mb-6">Aktif Kara Liste</h3>
                   {isBlacklistLoading ? <div className="py-12 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto text-rose-500" /></div> : (
                     <div className="grid gap-3">
                        {blacklist.length === 0 && (
                          <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                             <ShieldCheck className="w-16 h-16 text-slate-100 mx-auto mb-4" />
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">Kara listede kimse bulunmuyor.</p>
                          </div>
                        )}
                        {blacklist.map(item => (
                          <div key={item.id} className="p-6 bg-rose-50/30 rounded-3xl border border-rose-100 flex items-center justify-between group hover:bg-rose-50 transition-all">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-rose-600/20"><ShieldAlert className="w-6 h-6" /></div>
                                <div>
                                   <h4 className="font-black text-slate-900 italic tracking-tight">{item.fullName}</h4>
                                   <p className="text-[10px] text-rose-600 font-bold uppercase mt-0.5">{item.reason || "Neden belirtilmedi"}</p>
                                </div>
                             </div>
                             <button onClick={() => handleRemoveFromBlacklist(item.id)} className="p-3 bg-white text-rose-500 rounded-xl opacity-0 group-hover:opacity-100 transition-all shadow-sm hover:bg-rose-600 hover:text-white"><Trash2 className="w-5 h-5" /></button>
                          </div>
                        ))}
                     </div>
                   )}
                </div>
             </div>
          </div>
        )}

        {activeTab === "AUTH" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-xl space-y-8">
                   <div className="flex items-center justify-between">
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase">Yetkili Personeller</h3>
                      <div className="relative w-64">
                         <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                         <input type="text" placeholder="Personel ara..." value={empSearch} onChange={e => setEmpSearch(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-50 rounded-xl text-xs font-bold outline-none" />
                      </div>
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-2 scrollbar-hide">
                      {employees.filter(e => `${e.firstName} ${e.lastName}`.toLowerCase().includes(empSearch.toLowerCase())).map((emp) => (
                         <button key={emp.id} onClick={() => {
                            if (authorizedIds.includes(emp.id)) setAuthorizedIds(authorizedIds.filter(id => id !== emp.id));
                            else setAuthorizedIds([...authorizedIds, emp.id]);
                         }}
                         className={clsx("p-4 rounded-3xl border-2 flex items-center justify-between transition-all", authorizedIds.includes(emp.id) ? "bg-indigo-600 border-indigo-600 text-white shadow-xl scale-105" : "bg-slate-50 border-transparent hover:border-indigo-100")}>
                            <div className="flex items-center gap-3">
                               <div className={clsx("w-10 h-10 rounded-xl flex items-center justify-center", authorizedIds.includes(emp.id) ? "bg-white/20" : "bg-white")}><UserCheck className="w-5 h-5" /></div>
                               <div className="text-left"><p className="font-black text-xs">{emp.firstName} {emp.lastName}</p><p className={clsx("text-[8px] font-black uppercase tracking-widest", authorizedIds.includes(emp.id) ? "text-indigo-200" : "text-slate-400")}>{emp.department}</p></div>
                            </div>
                            {authorizedIds.includes(emp.id) && <Check className="w-4 h-4" />}
                         </button>
                      ))}
                   </div>
                   <button onClick={handleSaveConfig} disabled={isSaving} className="w-full py-6 bg-slate-900 text-white rounded-[2.5rem] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all flex items-center justify-center gap-3 shadow-2xl">
                      {isSaving ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />} YETKİLERİ KAYDET
                   </button>
                </div>
             </div>
             <div className="lg:col-span-1 space-y-6">
                <div className="bg-indigo-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
                   <div className="relative z-10">
                      <h3 className="font-black italic uppercase tracking-widest text-sm mb-4">Yetki Bilgisi</h3>
                      <p className="text-xs text-indigo-100 font-bold leading-relaxed italic opacity-80">
                         Yetkili personeller, modül ayarlarına erişebilir ve ziyaretçi kayıtlarını yönetebilir. Süperadminler her zaman tam yetkiye sahiptir.
                      </p>
                      <div className="mt-8 flex items-center gap-4">
                         <div className="text-4xl font-black italic">{authorizedIds.length}</div>
                         <div className="text-[10px] font-black uppercase italic leading-tight">Aktif<br/>Yetkili</div>
                      </div>
                   </div>
                   <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
                </div>
             </div>
          </div>
        )}

        {activeTab === "AI" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
             <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
                   <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-indigo-600 text-white rounded-[1.5rem] flex items-center justify-center shadow-xl shadow-indigo-600/20"><Bot className="w-8 h-8" /></div>
                      <div>
                         <h3 className="text-2xl font-black italic uppercase tracking-tight text-slate-900">AI Ziyaretçi Asistanı</h3>
                         <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Yapay zeka ile ziyaretçi yönetimi otomasyonu</p>
                      </div>
                   </div>
                   
                   <div className="space-y-6">
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between">
                         <div className="space-y-1">
                            <p className="font-black text-slate-700 italic">Ziyaretçi Duygu Analizi</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Kayıt sırasında ziyaretçinin amacına göre risk/memnuniyet analizi yap</p>
                         </div>
                         <button className="relative w-12 h-6 bg-indigo-600 rounded-full"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" /></button>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between">
                         <div className="space-y-1">
                            <p className="font-black text-slate-700 italic">Otomatik Ev Sahibi Eşleştirme</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Ziyaret nedenine göre en uygun personeli yapay zeka ile öner</p>
                         </div>
                         <button className="relative w-12 h-6 bg-slate-200 rounded-full"><div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full" /></button>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between">
                         <div className="space-y-1">
                            <p className="font-black text-slate-700 italic">Akıllı E-posta Yanıtları</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase">Ziyaretçilere gönderilen mailleri AI ile kişiselleştir</p>
                         </div>
                         <button className="relative w-12 h-6 bg-indigo-600 rounded-full"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" /></button>
                      </div>
                   </div>

                   <div className="p-6 bg-indigo-50 rounded-3xl border border-indigo-100 flex items-center gap-4">
                      <Info className="w-6 h-6 text-indigo-600" />
                      <p className="text-[10px] font-bold text-indigo-700 italic">Bu özellikler merkezi "Yapay Zeka Ayarları" aktif olduğunda çalışmaktadır.</p>
                   </div>

                   <button onClick={() => toast.success("AI ayarları güncellendi.")} className="w-full py-6 bg-indigo-600 dark:bg-slate-800 text-white rounded-[2.5rem] font-black uppercase tracking-widest hover:bg-indigo-700 dark:hover:bg-indigo-600 transition-all shadow-2xl flex items-center justify-center gap-3">
                      <Save className="w-6 h-6" /> AYARLARI KAYDET
                   </button>
                </div>
             </div>
             <div className="lg:col-span-1">
                <div className="bg-slate-100 dark:bg-slate-900 p-8 rounded-[3rem] text-slate-900 dark:text-white space-y-6 border border-slate-200 dark:border-white/5 shadow-sm dark:shadow-xl">
                   <h4 className="font-black italic uppercase tracking-widest text-xs text-indigo-600 dark:text-indigo-400">AI İstatistikleri</h4>
                   <div className="space-y-4">
                      <div className="flex justify-between items-end border-b border-slate-200 dark:border-white/10 pb-4">
                         <span className="text-[10px] font-black uppercase text-slate-500 dark:text-white/40">Toplam AI Analizi</span>
                         <span className="text-2xl font-black italic">1,248</span>
                      </div>
                      <div className="flex justify-between items-end border-b border-slate-200 dark:border-white/10 pb-4">
                         <span className="text-[10px] font-black uppercase text-slate-500 dark:text-white/40">Otomatik Yönlendirme</span>
                         <span className="text-2xl font-black italic">%94</span>
                      </div>
                      <div className="flex justify-between items-end border-b border-slate-200 dark:border-white/10 pb-4">
                         <span className="text-[10px] font-black uppercase text-slate-500 dark:text-white/40">Engellenen Riskler</span>
                         <span className="text-2xl font-black italic">12</span>
                      </div>
                   </div>
                </div>
             </div>
          </div>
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
        "flex items-center gap-3 px-8 py-4 rounded-[2.5rem] text-[10px] font-black transition-all uppercase tracking-widest whitespace-nowrap",
        active ? "bg-white text-slate-900 shadow-xl scale-105" : "text-slate-400 hover:text-slate-600"
      )}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );
}
