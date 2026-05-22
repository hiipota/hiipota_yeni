"use client";

import { useState, useEffect } from "react";
import { 
  FileText, Shield, AlertCircle, 
  CheckCircle2, XCircle, Plus, 
  Trash2, Loader2, Save, Info,
  ListChecks, Mail, Send, Eye, Zap,
  Building, Briefcase, UserCheck
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

export default function OnboardingSettingsPage() {
  const [activeTab, setActiveTab] = useState<"DOCS" | "CHECKLIST" | "MAIL" | "FEATURES">("DOCS");
  const [data, setData] = useState<any>({ 
    globalTemplates: [], 
    customDocuments: [],
    checklistTemplates: [],
    mailTemplates: [],
    generalSetting: {
        enableCultureSurvey: false,
        enableHardwareInventory: true,
        videoTrackingEnabled: false
    }
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/onboarding/settings");
      const d = await res.json();
      setData({
        globalTemplates: d.globalTemplates || [],
        customDocuments: d.customDocuments || [],
        generalSetting: d.generalSetting || { enableCultureSurvey: false, enableHardwareInventory: true, videoTrackingEnabled: false },
        checklistTemplates: [
            { id: "1", title: "Kurumsal Oryantasyon Eğitimi", category: "EĞİTİM", status: "MANDATORY" },
            { id: "2", title: "Bilgi Güvenliği Farkındalık Testi", category: "BİLGİ İŞLEM", status: "MANDATORY" },
            { id: "3", title: "İş Sağlığı ve Güvenliği Eğitimi", category: "İSG", status: "MANDATORY" },
            { id: "4", title: "Yemek Kartı / Multinet Tanımlama", category: "İDARİ İŞLER", status: "OPTIONAL" },
            { id: "5", title: "Özel Sağlık Sigortası Girişi", category: "İK", status: "OPTIONAL" }
        ],
        mailTemplates: d.mailTemplates || [
            { 
                type: "WELCOME", 
                subject: "Ailemize Hoş Geldiniz! 🚀", 
                body: "Sayın {firstName} {lastName},\n\nHiipota ekibine katıldığınız için mutluyuz! İşe başlama sürecinizi kolaylaştırmak adına ekteki Hoş Geldin Paketini incelemenizi rica ederiz.\n\nSürecinizi Onboarding panelinden takip edebilirsiniz.\n\nBaşarılar dileriz." 
            },
            { 
                type: "DOCUMENT_REMINDER", 
                subject: "Eksik Evrak Hatırlatması 📋", 
                body: "Merhaba {firstName},\n\nİşe giriş işlemlerinizin tamamlanabilmesi için sistemde bekleyen eksik evraklarınız bulunmaktadır. Lütfen en kısa sürede yükleme yapınız.\n\nİyi çalışmalar." 
            }
        ]
      });
    } catch (err) {
      toast.error("Ayarlar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleGeneralSettingChange = (field: string, value: boolean) => {
    setData((prev: any) => ({
      ...prev,
      generalSetting: { ...prev.generalSetting, [field]: value }
    }));
  };

  const handleGlobalStatusChange = (tplId: string, status: string) => {
    setData((prev: any) => ({
      ...prev,
      globalTemplates: prev.globalTemplates.map((t: any) => 
        t.id === tplId ? { ...t, status } : t
      )
    }));
  };

  const addCustomDoc = () => {
    setData((prev: any) => ({
      ...prev,
      customDocuments: [
        ...prev.customDocuments,
        { id: `new-${Date.now()}`, name: "", description: "", status: "MANDATORY", category: "ALL" }
      ]
    }));
  };

  const handleCustomChange = (id: string, field: string, value: string) => {
    setData((prev: any) => ({
      ...prev,
      customDocuments: prev.customDocuments.map((cd: any) => 
        cd.id === id ? { ...cd, [field]: value } : cd
      )
    }));
  };

  const removeCustomDoc = (id: string) => {
    setData((prev: any) => ({
      ...prev,
      customDocuments: prev.customDocuments.filter((cd: any) => cd.id !== id)
    }));
  };

  const handleMailChange = (type: string, field: string, value: string) => {
    setData((prev: any) => ({
      ...prev,
      mailTemplates: prev.mailTemplates.map((m: any) => 
        m.type === type ? { ...m, [field]: value } : m
      )
    }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/onboarding/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          globalSettings: data.globalTemplates.map((t: any) => ({ templateId: t.id, status: t.status })),
          customDocs: data.customDocuments,
          checklistTemplates: data.checklistTemplates,
          mailTemplates: data.mailTemplates,
          generalSetting: data.generalSetting
        })
      });
      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi");
        fetchSettings();
      }
    } catch (err) {
      toast.error("Kayıt sırasında hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-[60vh]">
      <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20 px-4 lg:px-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight italic uppercase leading-none">Onboarding Yapılandırması</h1>
          <p className="text-xs text-slate-400 font-bold uppercase mt-2 italic tracking-widest">Profesyonel Karşılama ve Kusursuz Arşiv Sistemi</p>
        </div>
        <button 
          onClick={saveSettings}
          disabled={saving}
          className="flex items-center justify-center gap-3 px-10 py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-xs hover:bg-indigo-700 transition-all shadow-2xl shadow-indigo-200 uppercase italic"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-5 h-5" />}
          Değişiklikleri Yayınla
        </button>
      </div>

      {/* Modern Tab Navigation */}
      <div className="flex items-center gap-2 p-2 bg-slate-100/50 rounded-[2.5rem] border border-slate-200/60 w-fit">
        {[
          { id: "DOCS", label: "Belge Şablonları", icon: <FileText className="w-4 h-4" /> },
          { id: "CHECKLIST", label: "İşbaşı Aksiyonları", icon: <ListChecks className="w-4 h-4" /> },
          { id: "MAIL", label: "E-posta Bildirimleri", icon: <Mail className="w-4 h-4" /> },
          { id: "FEATURES", label: "Modül Özellikleri", icon: <Zap className="w-4 h-4" /> }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={clsx(
              "flex items-center gap-2 px-8 py-3.5 rounded-[1.8rem] text-[10px] font-black uppercase italic transition-all",
              activeTab === tab.id ? "bg-white text-indigo-600 shadow-sm shadow-indigo-100" : "text-slate-400 hover:text-slate-600"
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        <div className="lg:col-span-3 space-y-8">
          
          {activeTab === "DOCS" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Global Templates Section */}
                <section className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="p-10 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-black text-slate-900 uppercase italic flex items-center gap-3 tracking-widest">
                                <Shield className="w-6 h-6 text-indigo-600" /> Standart İK Belgeleri
                            </h2>
                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase italic">Tüm personel için zorunlu olan genel belgeler</p>
                        </div>
                    </div>
                    <div className="divide-y divide-slate-50">
                        {data.globalTemplates.map((tpl: any) => (
                            <div key={tpl.id} className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-slate-50 transition-all group">
                                <div className="max-w-md">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h3 className="text-sm font-black text-slate-800 uppercase italic">{tpl.name}</h3>
                                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[8px] font-black rounded-lg uppercase">{tpl.category || "GENEL"}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">{tpl.description}</p>
                                </div>
                                <div className="flex items-center gap-2 bg-white border border-slate-100 p-1.5 rounded-2xl shadow-inner">
                                    {[
                                        { id: "MANDATORY", label: "Zorunlu", color: "text-amber-600", bg: "bg-amber-50" },
                                        { id: "OPTIONAL", label: "Opsiyonel", color: "text-blue-600", bg: "bg-blue-50" },
                                        { id: "HIDDEN", label: "Kaldır", color: "text-slate-400", bg: "bg-slate-50" }
                                    ].map(status => (
                                        <button
                                            key={status.id}
                                            onClick={() => handleGlobalStatusChange(tpl.id, status.id)}
                                            className={clsx(
                                                "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all",
                                                tpl.status === status.id ? `${status.bg} ${status.color} shadow-sm border border-current/10` : "text-slate-300 hover:text-slate-500"
                                            )}
                                        >
                                            {status.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Custom Documents Section */}
                <section className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="p-10 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-black text-slate-900 uppercase italic flex items-center gap-3 tracking-widest">
                                <Plus className="w-6 h-6 text-emerald-600" /> Şirket & İş Kolu Özel Belgeleri
                            </h2>
                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase italic">Saha, Ofis veya Proje bazlı ek dökümantasyon setleri</p>
                        </div>
                        <button 
                            onClick={addCustomDoc}
                            className="p-4 bg-emerald-50 text-emerald-600 rounded-3xl hover:bg-emerald-100 transition-all border border-emerald-100 shadow-lg shadow-emerald-100"
                        >
                            <Plus className="w-6 h-6" />
                        </button>
                    </div>
                    <div className="p-10 space-y-6">
                        {data.customDocuments.map((cd: any) => (
                            <div key={cd.id} className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start bg-slate-50/30 p-8 rounded-[2.5rem] border border-slate-100 group transition-all hover:border-indigo-100">
                                <div className="md:col-span-4 space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase italic ml-2">BELGE ADI</label>
                                        <input 
                                            className="w-full bg-white border-slate-100 rounded-2xl text-xs font-black uppercase italic focus:ring-indigo-600 shadow-sm px-5 py-4 transition-all"
                                            placeholder="Örn: Saha Güvenlik Talimatı"
                                            value={cd.name}
                                            onChange={(e) => handleCustomChange(cd.id, "name", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase italic ml-2">İŞ KOLU / KATEGORİ</label>
                                        <select 
                                            className="w-full bg-white border-slate-100 rounded-2xl text-[10px] font-black uppercase italic focus:ring-indigo-600 shadow-sm px-5 py-4 transition-all"
                                            value={cd.category || "ALL"}
                                            onChange={(e) => handleCustomChange(cd.id, "category", e.target.value)}
                                        >
                                            <option value="ALL">Tüm Personel</option>
                                            <option value="OFFICE">Sadece Ofis</option>
                                            <option value="FIELD">Sadece Saha</option>
                                            <option value="EXECUTIVE">Yönetici Kadro</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="md:col-span-6 space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-[9px] font-black text-slate-400 uppercase italic ml-2">AÇIKLAMA</label>
                                        <textarea 
                                            className="w-full bg-white border-slate-100 rounded-2xl text-[10px] font-bold focus:ring-indigo-600 shadow-sm px-5 py-4 transition-all"
                                            placeholder="Personelin yüklerken nelere dikkat etmesi gerektiğini buraya yazın..."
                                            rows={4}
                                            value={cd.description}
                                            onChange={(e) => handleCustomChange(cd.id, "description", e.target.value)}
                                        />
                                    </div>
                                </div>
                                <div className="md:col-span-2 flex flex-col items-end gap-4 h-full justify-between py-2">
                                    <select 
                                        className="w-full bg-white border-slate-100 rounded-2xl text-[10px] font-black uppercase italic focus:ring-indigo-600 shadow-sm px-4 py-3"
                                        value={cd.status}
                                        onChange={(e) => handleCustomChange(cd.id, "status", e.target.value)}
                                    >
                                        <option value="MANDATORY">Zorunlu</option>
                                        <option value="OPTIONAL">Opsiyonel</option>
                                    </select>
                                    <button 
                                        onClick={() => removeCustomDoc(cd.id)}
                                        className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-all border border-red-100"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
          )}

          {activeTab === "CHECKLIST" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <section className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="p-10 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-black text-slate-900 uppercase italic flex items-center gap-3 tracking-widest">
                                <ListChecks className="w-6 h-6 text-indigo-600" /> İşbaşı Aksiyon Listesi
                            </h2>
                            <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase italic">Belge dışındaki tüm operasyonel adımları yönetin</p>
                        </div>
                        <button className="p-4 bg-indigo-50 text-indigo-600 rounded-3xl hover:bg-indigo-100 transition-all border border-indigo-100 shadow-lg shadow-indigo-100">
                            <Plus className="w-6 h-6" />
                        </button>
                    </div>
                    <div className="p-10 space-y-4">
                        {data.checklistTemplates.map((item: any) => (
                            <div key={item.id} className="flex items-center justify-between p-6 bg-white border border-slate-100 rounded-3xl hover:border-indigo-200 transition-all group">
                                <div className="flex items-center gap-6">
                                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-inner">
                                        <CheckCircle2 className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black text-slate-800 uppercase italic">{item.title}</p>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-[9px] font-black text-indigo-500 uppercase italic tracking-wider">{item.category}</span>
                                            <span className="w-1 h-1 bg-slate-300 rounded-full" />
                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{item.status === "MANDATORY" ? "Zorunlu Adım" : "Opsiyonel"}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                                    <button className="p-3 text-slate-300 hover:text-slate-600 bg-slate-50 rounded-xl"><Plus className="w-4 h-4" /></button>
                                    <button className="p-3 text-slate-300 hover:text-red-500 bg-red-50/0 hover:bg-red-50 rounded-xl"><Trash2 className="w-4 h-4" /></button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
          )}

          {activeTab === "MAIL" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <section className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="p-10 border-b border-slate-50 bg-slate-50/50">
                        <h2 className="text-base font-black text-slate-900 uppercase italic flex items-center gap-3 tracking-widest">
                            <Mail className="w-6 h-6 text-indigo-600" /> Kurumsal Bildirim Ayarları
                        </h2>
                        <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase italic">Personel ile otomatik kurumsal dilde iletişim kurun</p>
                    </div>
                    <div className="p-10 space-y-12">
                        {data.mailTemplates.map((mail: any) => (
                            <div key={mail.type} className="space-y-6">
                                <div className="flex items-center justify-between bg-indigo-50/50 p-6 rounded-[2rem] border border-indigo-100/50">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-100">
                                            <Send className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="text-[11px] font-black text-indigo-600 uppercase italic tracking-widest">
                                                {mail.type === "WELCOME" ? "HOŞ GELDİN MESAJI" : "EVRAK HATIRLATMA"}
                                            </p>
                                            <p className="text-[9px] text-slate-400 font-bold uppercase mt-1 italic">Değişkenler: {'{firstName}'}, {'{lastName}'}, {'{systemLink}'}</p>
                                        </div>
                                    </div>
                                    <button className="px-5 py-2.5 bg-white border border-indigo-200 text-indigo-600 rounded-xl font-black text-[10px] uppercase italic hover:bg-indigo-600 hover:text-white transition-all shadow-sm">TEST GÖNDER</button>
                                </div>
                                <div className="grid grid-cols-1 gap-4 px-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">E-POSTA KONUSU</label>
                                        <input 
                                            className="w-full bg-slate-50/50 border-slate-100 rounded-2xl text-xs font-black uppercase italic focus:ring-indigo-600 px-6 py-4 transition-all"
                                            value={mail.subject}
                                            onChange={(e) => handleMailChange(mail.type, "subject", e.target.value)}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase italic ml-2">E-POSTA İÇERİĞİ</label>
                                        <textarea 
                                            className="w-full bg-slate-50/50 border-slate-100 rounded-3xl text-[11px] font-medium leading-relaxed focus:ring-indigo-600 px-6 py-6 transition-all"
                                            rows={8}
                                            value={mail.body}
                                            onChange={(e) => handleMailChange(mail.type, "body", e.target.value)}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
          )}

          {activeTab === "FEATURES" && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <section className="bg-white rounded-[3.5rem] border border-slate-100 shadow-sm overflow-hidden">
                    <div className="p-10 border-b border-slate-50 bg-slate-50/50">
                        <h2 className="text-base font-black text-slate-900 uppercase italic flex items-center gap-3 tracking-widest">
                            <Zap className="w-6 h-6 text-indigo-600" /> Modül Yetenekleri & Otomasyon
                        </h2>
                        <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase italic">Şirket kültürünüze göre modül davranışlarını özelleştirin</p>
                    </div>
                    <div className="p-10 space-y-10">
                        
                        {/* Point 8: Culture Survey */}
                        <div className="flex items-start justify-between gap-10 p-8 rounded-[2.5rem] border border-slate-50 hover:bg-slate-50/50 transition-all group">
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-3">
                                    <h3 className="text-sm font-black text-slate-800 uppercase italic">Kültür ve Memnuniyet Anketi</h3>
                                    <span className="px-2 py-0.5 bg-amber-50 text-amber-600 text-[8px] font-black rounded-lg uppercase">ADMİN YETKİLİ</span>
                                </div>
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">
                                    İşbaşı (Onboarding) süreci tamamlanan personellere, deneyimlerini ölçmek ve İK süreçlerini iyileştirmek adına otomatik olarak bir dijital anket gönderir. Bu anket sonuçları sadece Süper Admin ve yetkili Şirket Adminleri tarafından görüntülenebilir.
                                </p>
                                <div className="flex items-center gap-2 mt-4 text-[9px] font-bold text-indigo-600 uppercase italic bg-indigo-50/50 w-fit px-3 py-1.5 rounded-lg">
                                    <Shield className="w-3 h-3" /> Bu ayar şirkete özel olarak açılıp kapatılabilir.
                                </div>
                            </div>
                            <div 
                                onClick={() => handleGeneralSettingChange("enableCultureSurvey", !data.generalSetting.enableCultureSurvey)}
                                className={clsx(
                                    "w-20 h-10 rounded-full p-1 cursor-pointer transition-all duration-300 relative",
                                    data.generalSetting.enableCultureSurvey ? "bg-indigo-600" : "bg-slate-200"
                                )}
                            >
                                <div className={clsx(
                                    "w-8 h-8 bg-white rounded-full shadow-lg transition-all duration-300 transform",
                                    data.generalSetting.enableCultureSurvey ? "translate-x-10" : "translate-x-0"
                                )} />
                            </div>
                        </div>

                        {/* Point 9: Hardware Inventory */}
                        <div className="flex items-start justify-between gap-10 p-8 rounded-[2.5rem] border border-slate-50 hover:bg-slate-50/50 transition-all group">
                            <div className="flex-1 space-y-2">
                                <h3 className="text-sm font-black text-slate-800 uppercase italic">Donanım Envanter Otomasyonu</h3>
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">
                                    Checklist üzerinden "Zimmet Teslimi" adımı tamamlandığında, ilgili ekipmanı otomatik olarak personelin üzerine zimmetler ve envanter modülüne veri gönderir.
                                </p>
                            </div>
                            <div 
                                onClick={() => handleGeneralSettingChange("enableHardwareInventory", !data.generalSetting.enableHardwareInventory)}
                                className={clsx(
                                    "w-20 h-10 rounded-full p-1 cursor-pointer transition-all duration-300 relative",
                                    data.generalSetting.enableHardwareInventory ? "bg-indigo-600" : "bg-slate-200"
                                )}
                            >
                                <div className={clsx(
                                    "w-8 h-8 bg-white rounded-full shadow-lg transition-all duration-300 transform",
                                    data.generalSetting.enableHardwareInventory ? "translate-x-10" : "translate-x-0"
                                )} />
                            </div>
                        </div>

                        {/* Point 3: Video Tracking */}
                        <div className="flex items-start justify-between gap-10 p-8 rounded-[2.5rem] border border-slate-50 hover:bg-slate-50/50 transition-all group">
                            <div className="flex-1 space-y-2">
                                <h3 className="text-sm font-black text-slate-800 uppercase italic">Oryantasyon Video İzleme Takibi</h3>
                                <p className="text-[11px] text-slate-400 font-medium leading-relaxed italic">
                                    Personelin oryantasyon videolarını ne kadar süreyle izlediğini saniye bazlı takip eder. İzleme tamamlanmasa dahi onboarding sürecinin bitirilmesine engel olmaz, ancak İK panelinde izleme oranı raporlanır.
                                </p>
                            </div>
                            <div 
                                onClick={() => handleGeneralSettingChange("videoTrackingEnabled", !data.generalSetting.videoTrackingEnabled)}
                                className={clsx(
                                    "w-20 h-10 rounded-full p-1 cursor-pointer transition-all duration-300 relative",
                                    data.generalSetting.videoTrackingEnabled ? "bg-indigo-600" : "bg-slate-200"
                                )}
                            >
                                <div className={clsx(
                                    "w-8 h-8 bg-white rounded-full shadow-lg transition-all duration-300 transform",
                                    data.generalSetting.videoTrackingEnabled ? "translate-x-10" : "translate-x-0"
                                )} />
                            </div>
                        </div>

                    </div>
                </section>
            </div>
          )}
        </div>

        {/* Sidebar / Info */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-600/30 blur-[80px] -mr-20 -mt-20 group-hover:scale-125 transition-transform duration-1000" />
              <div className="relative z-10">
                <h3 className="text-[11px] font-black uppercase italic tracking-widest text-indigo-400 mb-6 flex items-center gap-3">
                    <Info className="w-5 h-5" /> Tasarım İlkeleri
                </h3>
                <div className="space-y-6">
                    <div className="flex gap-4">
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0" />
                        <p className="text-[11px] text-slate-300 font-medium leading-relaxed italic">
                            Kurumsal dilde yazılan mailler personelin aidiyet hissini artırır.
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0" />
                        <p className="text-[11px] text-slate-300 font-medium leading-relaxed italic">
                            İş koluna özel belge setleri (Saha vs.) operasyonel hataları %40 azaltır.
                        </p>
                    </div>
                    <div className="flex gap-4">
                        <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 flex-shrink-0" />
                        <p className="text-[11px] text-slate-300 font-medium leading-relaxed italic">
                            Kontrol listeleri ile fiziksel (PC teslimi vs.) süreçler asla aksamaz.
                        </p>
                    </div>
                </div>
                <div className="mt-10 p-6 bg-white/5 rounded-[2rem] border border-white/5 text-center">
                    <p className="text-[10px] font-black text-indigo-400 uppercase italic">Kusursuz Arşiv Sistemi</p>
                    <p className="text-[32px] font-black italic text-white mt-1 leading-none uppercase tracking-tighter">Hiipota</p>
                </div>
              </div>
           </div>

           <div className="bg-indigo-50/50 rounded-[3rem] p-8 border border-indigo-100 space-y-6">
              <h3 className="text-[10px] font-black text-indigo-600 uppercase italic tracking-widest">Hızlı İstatistik</h3>
              <div className="space-y-4">
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase italic">Zorunlu Belge</span>
                    <span className="text-xs font-black text-slate-900 italic">12</span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase italic">Opsiyonel Belge</span>
                    <span className="text-xs font-black text-slate-900 italic">4</span>
                 </div>
                 <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-500 uppercase italic">Özel Şablonlar</span>
                    <span className="text-xs font-black text-indigo-600 italic">2</span>
                 </div>
              </div>
              <div className="pt-4 border-t border-indigo-100">
                  <button className="w-full py-4 bg-white border border-indigo-200 text-indigo-600 rounded-2xl font-black text-[10px] uppercase italic hover:bg-indigo-50 transition-all shadow-sm">
                    VARSAILANLARA DÖN
                  </button>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
