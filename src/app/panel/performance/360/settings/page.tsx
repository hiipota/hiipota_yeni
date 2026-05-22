"use client";

import { useEffect, useState } from "react";
import { 
  Save, ArrowLeft, Plus, Trash, 
  Settings, Database, Smartphone, 
  Scale, HelpCircle, Loader2, 
  CheckCircle2, AlertCircle, Info, ShieldCheck, AlertTriangle,
  Mail
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Performance360SettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [settings, setSettings] = useState<any>({
    weightSelf: 20,
    weightManager: 40,
    weightSubordinate: 15,
    weightPeer: 15,
    weightColleague: 10,
    weightExternal: 10,
    minSubordinate: 2,
    maxSubordinate: 5,
    minPeer: 1,
    maxPeer: 3,
    minColleague: 1,
    maxColleague: 3,
    minExternal: 0,
    maxExternal: 2,
    evaluationDurationDays: 15,
    reminderStartDay: 4,
    allowEmployeeEvaluateManager: false,
    isAnonymous: true,
  });
  const [smsSettings, setSmsSettings] = useState<any[]>([]);
  const [emailTemplates, setEmailTemplates] = useState<any[]>([
    { type: 'INVITATION', subject: '360° Değerlendirme Daveti', body: 'Sayın {firstName} {lastName},\n\n{periodName} dönemi için değerlendirme sürecine davet edildiniz.\n\nSüreç Sonu: {endDate}', channel: 'EMAIL' },
    { type: 'REMINDER', subject: 'Hatırlatma: Değerlendirme Göreviniz', body: 'Sayın {firstName} {lastName},\n\nBekleyen değerlendirme görevlerinizi tamamlamanız için son {days} gün.', channel: 'EMAIL' },
    { type: 'COMPLETION', subject: 'Değerlendirme Tamamlandı', body: 'Tebrikler! Değerlendirme sürecini başarıyla tamamladınız.', channel: 'EMAIL' }
  ]);
  const [questions, setQuestions] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("WEIGHTS"); // WEIGHTS, QUESTIONS, EMAILS, INTEGRATION, PRIVACY
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const settingsRes = await fetch("/api/performance/360/settings");
      const settingsData = await settingsRes.json();
      if (settingsData.settings) setSettings(settingsData.settings);
      if (settingsData.smsSettings) setSmsSettings(settingsData.smsSettings);

      const templatesRes = await fetch("/api/performance/360/settings/templates");
      const templatesData = await templatesRes.json();
      if (templatesData && templatesData.length > 0) setEmailTemplates(templatesData);

      const questionsRes = await fetch("/api/performance/360/templates?type=question");
      const questionsData = await questionsRes.json();
      setQuestions(questionsData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/performance/360/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings, smsSettings }),
      });

      const templatesRes = await fetch("/api/performance/360/settings/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ templates: emailTemplates }),
      });

      if (res.ok && templatesRes.ok) {
        toast.success("Ayarlar ve şablonlar başarıyla kaydedildi");
      }
    } catch (err) {
      toast.error("Kaydedilirken bir hata oluştu");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  return (
    <div className="space-y-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            href="/panel/performance/360"
            className="p-3 hover:bg-slate-100 rounded-2xl transition-all"
          >
            <ArrowLeft className="w-6 h-6 text-slate-400" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Modül Ayarları</h1>
            <p className="text-sm text-slate-400 font-medium tracking-tight">360° değerlendirme sürecini şirketinize özel yapılandırın.</p>
          </div>
        </div>
        
        <button 
          onClick={handleSave}
          disabled={isSaving || (settings.weightSelf + settings.weightManager + settings.weightSubordinate + settings.weightPeer + settings.weightColleague + settings.weightExternal) !== 100}
          className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black transition-all shadow-xl shadow-indigo-100 flex items-center gap-2 active:scale-95 disabled:opacity-50 disabled:grayscale"
        >
          {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
          DEĞİŞİKLİKLERİ KAYDET
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Nav Tabs */}
        <div className="lg:w-72 space-y-2">
          <SettingsTab active={activeTab === "WEIGHTS"} icon={Scale} label="Puan Ağırlıkları" onClick={() => setActiveTab("WEIGHTS")} />
          <SettingsTab active={activeTab === "QUESTIONS"} icon={Database} label="Soru Bankası" onClick={() => setActiveTab("QUESTIONS")} />
          <SettingsTab active={activeTab === "EMAILS"} icon={Mail} label="Email Şablonları" onClick={() => setActiveTab("EMAILS")} />
          <SettingsTab active={activeTab === "INTEGRATION"} icon={Smartphone} label="SMS & Entegrasyon" onClick={() => setActiveTab("INTEGRATION")} />
          <SettingsTab active={activeTab === "PRIVACY"} icon={ShieldCheck} label="KVKK & Gizlilik" onClick={() => setActiveTab("PRIVACY")} />
        </div>

        {/* Content Area */}
        <div className="flex-1">
          {activeTab === "WEIGHTS" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-10">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Değerlendirme Ağırlıkları</h3>
                <p className="text-sm text-slate-400 font-medium">Toplam puanın hangi katılımcı grubundan ne oranda etkileneceğini belirleyin. (Toplam %100 olmalıdır)</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <WeightInput label="Kendisi (%)" value={settings.weightSelf} onChange={(v: number) => setSettings({...settings, weightSelf: v})} />
                <WeightInput label="Yönetici (%)" value={settings.weightManager} onChange={(v: number) => setSettings({...settings, weightManager: v})} />
                <WeightInput label="Astlar (%)" value={settings.weightSubordinate} onChange={(v: number) => setSettings({...settings, weightSubordinate: v})} />
                <WeightInput label="Üstler (%)" value={settings.weightPeer} onChange={(v: number) => setSettings({...settings, weightPeer: v})} />
                <WeightInput label="Dengiler (%)" value={settings.weightColleague} onChange={(v: number) => setSettings({...settings, weightColleague: v})} />
                <WeightInput label="Dış Katılımcılar (%)" value={settings.weightExternal} onChange={(v: number) => setSettings({...settings, weightExternal: v})} />
              </div>

              <div className="pt-6 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={clsx(
                    "w-3 h-3 rounded-full",
                    (settings.weightSelf + settings.weightManager + settings.weightSubordinate + settings.weightPeer + settings.weightColleague + settings.weightExternal) === 100 
                    ? "bg-emerald-500 shadow-lg shadow-emerald-200" 
                    : "bg-red-500 shadow-lg shadow-red-200"
                  )} />
                  <span className="font-black text-slate-900">TOPLAM: %{(() => {
                    const total = settings.weightSelf + settings.weightManager + settings.weightSubordinate + settings.weightPeer + settings.weightColleague + settings.weightExternal;
                    return total;
                  })()}</span>
                </div>
                {(() => {
                  const total = settings.weightSelf + settings.weightManager + settings.weightSubordinate + settings.weightPeer + settings.weightColleague + settings.weightExternal;
                  if (total === 100) return <p className="text-xs text-emerald-600 font-bold">Ağırlık dengesi mükemmel!</p>;
                  const diff = 100 - total;
                  return (
                    <p className="text-xs text-red-500 font-bold animate-pulse">
                      {diff > 0 ? `%${diff} daha eklenmeli.` : `%${Math.abs(diff)} azaltılmalı.`}
                    </p>
                  );
                })()}
              </div>
            </div>
          )}

          {activeTab === "QUESTIONS" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Soru Bankası</h3>
                <button className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs hover:bg-indigo-600 transition-all">
                  <Plus className="w-4 h-4" />
                  YENİ SORU EKLE
                </button>
              </div>

              <div className="space-y-4">
                {questions.map((q) => (
                  <div key={q.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <span className="px-3 py-1 bg-white rounded-full text-[10px] font-black text-indigo-600 shadow-sm uppercase tracking-widest">{q.category}</span>
                      <p className="font-bold text-slate-700">{q.question}</p>
                    </div>
                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                      <button className="p-2 hover:bg-white rounded-lg text-slate-400 hover:text-red-500"><Trash className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "EMAILS" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Email Şablonları</h3>
                <p className="text-sm text-slate-400 font-medium">Değerlendirme süreci boyunca gönderilecek kurumsal mailleri özelleştirin.</p>
              </div>

              <div className="grid gap-8">
                {emailTemplates.map((template, idx) => (
                  <div key={template.type} className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                          <Mail className="w-5 h-5" />
                        </div>
                        <span className="font-black text-slate-900 tracking-tight">
                          {template.type === 'INVITATION' ? 'Sürece Davet Maili' : 
                           template.type === 'REMINDER' ? 'Hatırlatma Maili' : 
                           'Tamamlama Teşekkür Maili'}
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={template.isActive ?? true}
                          onChange={(e) => {
                            const newTemplates = [...emailTemplates];
                            newTemplates[idx].isActive = e.target.checked;
                            setEmailTemplates(newTemplates);
                          }}
                          className="sr-only peer" 
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">E-POSTA KONUSU</label>
                        <input 
                          type="text" 
                          value={template.subject}
                          onChange={(e) => {
                            const newTemplates = [...emailTemplates];
                            newTemplates[idx].subject = e.target.value;
                            setEmailTemplates(newTemplates);
                          }}
                          className="w-full px-6 py-4 bg-white rounded-2xl border-2 border-transparent focus:border-indigo-600 transition-all font-bold text-sm text-slate-700 outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">MESAJ İÇERİĞİ</label>
                        <textarea 
                          rows={4}
                          value={template.body}
                          onChange={(e) => {
                            const newTemplates = [...emailTemplates];
                            newTemplates[idx].body = e.target.value;
                            setEmailTemplates(newTemplates);
                          }}
                          className="w-full px-6 py-4 bg-white rounded-2xl border-2 border-transparent focus:border-indigo-600 transition-all font-medium text-sm text-slate-600 outline-none leading-relaxed"
                        />
                        <p className="text-[9px] text-slate-400 font-bold px-2 italic">Kullanılabilir Etiketler: {'{firstName}'}, {'{lastName}'}, {'{periodName}'}, {'{endDate}'}, {'{days}'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "INTEGRATION" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center">
                  <Smartphone className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">SMS Sağlayıcı Ayarları</h3>
              </div>

              <div className="grid gap-6">
                {["Netgsm", "İleti Merkezi", "Vatansms"].map((provider) => (
                  <div key={provider} className="p-8 rounded-[2.5rem] border border-slate-100 space-y-6 hover:border-indigo-200 transition-all">
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-black text-slate-900">{provider}</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" />
                        <div className="w-14 h-8 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input type="text" placeholder="API Key" className="px-6 py-4 bg-slate-50 rounded-2xl border-none font-bold text-sm focus:ring-2 focus:ring-indigo-600" />
                      <input type="text" placeholder="Sender ID" className="px-6 py-4 bg-slate-50 rounded-2xl border-none font-bold text-sm focus:ring-2 focus:ring-indigo-600" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "PRIVACY" && (
            <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-10">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                    <ShieldCheck className="w-6 h-6" />
                 </div>
                 <h3 className="text-2xl font-black text-slate-900 tracking-tight">KVKK & Veri Yönetimi</h3>
              </div>

              <div className="grid gap-6">
                 <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 flex items-center justify-between gap-6 hover:border-indigo-200 transition-all">
                    <div className="space-y-1">
                      <h4 className="text-lg font-black text-slate-900">Anonimite Koruması</h4>
                      <p className="text-sm text-slate-400 font-medium max-w-md">Değerlendiren kişilerin kimlik bilgilerini değerlendirilen kişiden tamamen gizle.</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer scale-125">
                      <input 
                        type="checkbox" 
                        checked={settings.isAnonymous}
                        onChange={(e) => setSettings({...settings, isAnonymous: e.target.checked})}
                        className="sr-only peer" 
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                 </div>

                 <PrivacyCard 
                   title="Veri Anonimleştirme" 
                   desc="Süresi dolan değerlendirme sonuçlarını isimlerden arındırarak sadece istatistiksel veri olarak saklayın."
                   btnLabel="ANONİMLEŞTİRMEYİ BAŞLAT"
                   color="blue"
                 />
                 <PrivacyCard 
                   title="Toplu Veri Silme" 
                   desc="Belirli bir dönemden önceki tüm 360° değerlendirme verilerini kalıcı olarak sistemden temizleyin."
                   btnLabel="VERİLERİ TEMİZLE"
                   color="red"
                 />
              </div>

              <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 flex items-start gap-4">
                 <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
                 <p className="text-xs text-slate-500 font-medium leading-relaxed">
                   **Önemli Not:** Yapılan anonimleştirme ve silme işlemleri geri alınamaz. Bu işlemler şirketinizin veri saklama politikasına uygun olarak gerçekleştirilmelidir.
                 </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PrivacyCard({ title, desc, btnLabel, color }: any) {
  return (
    <div className="p-8 rounded-[2.5rem] border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-indigo-100 transition-all">
       <div className="space-y-1">
          <h4 className="text-lg font-black text-slate-900">{title}</h4>
          <p className="text-sm text-slate-400 font-medium max-w-md">{desc}</p>
       </div>
       <button className={clsx(
         "px-8 py-4 rounded-2xl font-black text-[10px] tracking-widest transition-all shadow-lg",
         color === 'blue' ? "bg-slate-900 text-white hover:bg-indigo-600" : "bg-red-50 text-red-600 hover:bg-red-600 hover:text-white"
       )}>
         {btnLabel}
       </button>
    </div>
  );
}



function SettingsTab({ active, icon: Icon, label, onClick }: any) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "w-full flex items-center gap-4 p-5 rounded-3xl font-black text-sm transition-all text-left",
        active ? "bg-slate-900 text-white shadow-2xl scale-105" : "bg-white text-slate-400 hover:bg-slate-50"
      )}
    >
      <Icon className="w-5 h-5" />
      {label}
    </button>
  );
}

function WeightInput({ label, value, onChange }: any) {
  return (
    <div className="space-y-3">
      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">{label}</label>
      <div className="relative">
        <input 
          type="number" 
          value={value}
          onChange={(e) => onChange(parseInt(e.target.value) || 0)}
          className="w-full px-8 py-5 bg-slate-50 rounded-[2rem] border-2 border-transparent focus:border-indigo-600 focus:bg-white transition-all font-black text-xl text-slate-900 outline-none"
        />
        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300">
          <Scale className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
