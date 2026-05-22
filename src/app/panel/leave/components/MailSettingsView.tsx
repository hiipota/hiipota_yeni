"use client";

import { useState, useEffect } from "react";
import { Mail, Save, Loader2, CheckCircle2, FileText, Settings2, Languages } from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";

export default function MailSettingsView() {
  const [settings, setSettings] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sRes, tRes] = await Promise.all([
        fetch("/api/leave/mail-settings"),
        fetch("/api/leave/mail-templates")
      ]);
      if (sRes.ok) {
        const d = await sRes.json();
        setSettings(d.settings || { enableMails: true, corporateFooter: "", testModeActive: true });
      }
      if (tRes.ok) {
        const d = await tRes.json();
        setTemplates(d.templates || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/leave/mail-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) toast.success("Ayarlar kaydedildi");
    } catch (e) {
      toast.error("Hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  const saveTemplate = async () => {
    if (!activeTemplate) return;
    setSaving(true);
    try {
      const res = await fetch("/api/leave/mail-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(activeTemplate)
      });
      if (res.ok) {
        toast.success("Şablon güncellendi");
        setTemplates(prev => prev.map(t => t.type === activeTemplate.type ? activeTemplate : t));
        setActiveTemplate(null);
      }
    } catch (e) {
      toast.error("Hata oluştu");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Sol Panel: Genel Ayarlar */}
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600">
              <Languages className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-black italic uppercase tracking-tight">Kurumsal Dil & Ayarlar</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
              <div>
                <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">E-posta Bildirimleri</p>
                <p className="text-[9px] text-slate-400 italic">Sistem maillerini aç/kapat</p>
              </div>
              <button 
                onClick={() => setSettings({ ...settings, enableMails: !settings.enableMails })}
                className={clsx("relative w-10 h-5 rounded-full transition-all", settings.enableMails ? "bg-indigo-600" : "bg-slate-300")}
              >
                <div className={clsx("absolute top-1 w-3 h-3 bg-white rounded-full transition-all", settings.enableMails ? "left-6" : "left-1")} />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-white/5 rounded-2xl">
              <div>
                <p className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white">Test Modu</p>
                <p className="text-[9px] text-slate-400 italic">Mailleri gerçek göndermek yerine logla</p>
              </div>
              <button 
                onClick={() => setSettings({ ...settings, testModeActive: !settings.testModeActive })}
                className={clsx("relative w-10 h-5 rounded-full transition-all", settings.testModeActive ? "bg-amber-500" : "bg-slate-300")}
              >
                <div className={clsx("absolute top-1 w-3 h-3 bg-white rounded-full transition-all", settings.testModeActive ? "left-6" : "left-1")} />
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase italic text-slate-400 ml-2">Kurumsal İmza / Alt Bilgi</label>
              <textarea 
                value={settings.corporateFooter || ""}
                onChange={(e) => setSettings({ ...settings, corporateFooter: e.target.value })}
                placeholder="Örn: Hiipota İnsan Kaynakları ekibi tarafından gönderilmiştir."
                className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl p-4 text-[10px] font-bold italic outline-none min-h-[100px]"
              />
            </div>

            <button 
              onClick={saveSettings}
              disabled={saving}
              className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-black italic text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              AYARLARI KAYDET
            </button>
          </div>
        </div>
      </div>

      {/* Sağ Panel: Şablonlar */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                <FileText className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-black italic uppercase tracking-tight">E-posta Şablonları</h3>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.length === 0 && (
              <div className="col-span-2 py-8 text-center bg-slate-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-slate-200 dark:border-white/10">
                <p className="text-[10px] font-black uppercase italic text-slate-400">Şablon Bulunamadı</p>
                <p className="text-[9px] text-slate-400 italic">Sistem varsayılanları kullanılacaktır.</p>
              </div>
            )}
            {templates.map((t) => (
              <div key={t.id} className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 group hover:border-indigo-500/30 transition-all">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9px] font-black uppercase italic tracking-wider text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded leading-none">
                    {t.type}
                  </span>
                  {t.isGlobal && (
                    <span className="text-[8px] font-black uppercase italic text-slate-400">Global Varsayılan</span>
                  )}
                </div>
                <h4 className="text-[10px] font-black uppercase italic text-slate-900 dark:text-white mb-4 line-clamp-1">{t.subject}</h4>
                <button 
                  onClick={() => setActiveTemplate(t)}
                  className="w-full py-2 bg-white dark:bg-slate-800 border border-slate-100 dark:border-white/5 rounded-xl text-[9px] font-black uppercase italic hover:bg-slate-50 transition-all"
                >
                  ŞABLONU DÜZENLE
                </button>
              </div>
            ))}
          </div>
        </div>

        {activeTemplate && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border-2 border-indigo-500/20 shadow-2xl animate-in slide-in-from-bottom duration-300">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-black italic uppercase tracking-tight text-indigo-600">Şablonu Düzenle: {activeTemplate.type}</h3>
              <button onClick={() => setActiveTemplate(null)} className="text-[9px] font-black uppercase italic text-slate-400 hover:text-rose-500">İptal Et</button>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase italic text-slate-400 ml-2">Konu Satırı</label>
                <input 
                  type="text" 
                  value={activeTemplate.subject}
                  onChange={(e) => setActiveTemplate({ ...activeTemplate, subject: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl px-4 py-3 text-[10px] font-bold italic outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black uppercase italic text-slate-400 ml-2">İçerik (Body)</label>
                <textarea 
                  value={activeTemplate.body}
                  onChange={(e) => setActiveTemplate({ ...activeTemplate, body: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl p-4 text-[10px] font-bold italic outline-none min-h-[200px]"
                />
              </div>
              <div className="p-4 bg-indigo-50 dark:bg-indigo-500/5 rounded-2xl border border-indigo-100 dark:border-indigo-500/10">
                <p className="text-[9px] font-black uppercase italic text-indigo-600 mb-2">Kullanılabilir Değişkenler</p>
                <p className="text-[8px] font-bold italic text-slate-500">
                  {"{{employee_name}}, {{manager_name}}, {{leave_type}}, {{start_date}}, {{end_date}}, {{total_days}}, {{company_name}}, {{approval_link}}"}
                </p>
              </div>
              <button 
                onClick={saveTemplate}
                disabled={saving}
                className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-black italic text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                ŞABLONU KAYDET
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
