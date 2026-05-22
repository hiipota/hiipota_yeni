"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { 
  Settings2, Mail, Save, Loader2, 
  BellRing, Zap, ShieldCheck, Info, CreditCard, RefreshCw, Plus
} from "lucide-react";
import { toast } from "react-hot-toast";
import ModuleBanner from "@/components/ModuleBanner";
import { clsx } from "clsx";

export default function FleetSettingsPage() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);

  useEffect(() => {
    const query = tenantId ? `?tenantId=${tenantId}` : "";
    fetch(`/api/fleet/settings${query}`)
      .then(r => r.json())
      .then(data => {
        setSettings(data.settings || { aiAnalysisEnabled: true, reminderDays: 15, fuelAlertKm: 1000 });
        setTemplates(data.templates || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tenantId]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/fleet/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, settings, templates })
      });
      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi");
      } else {
        toast.error("Kaydedilirken bir hata oluştu");
      }
    } catch (err) {
      toast.error("Sistem hatası");
    } finally {
      setSaving(false);
    }
  };

  const handleSync = async (provider: string) => {
    toast.promise(
      fetch("/api/fleet/fuel-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, provider })
      }).then(async r => {
        if (!r.ok) throw new Error("Senkronizasyon hatası");
        return r.json();
      }),
      {
        loading: `${provider} verileri çekiliyor...`,
        success: (data) => `${data.recordsImported} kayıt başarıyla aktarıldı.`,
        error: "Bağlantı hatası oluştu."
      }
    );
  };

  const updateTemplate = (type: string, field: string, value: any) => {
    setTemplates(prev => prev.map(t => t.type === type ? { ...t, [field]: value } : t));
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-[10px] font-black uppercase italic tracking-widest text-slate-400">Ayarlar Yükleniyor...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="FİLO MODÜL AYARLARI"
          subtitle="Filo yönetimi için bildirim, mail ve yapay zeka kurallarını yapılandırın."
          icon={<Settings2 className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl space-y-8">
            <h3 className="text-sm font-black uppercase italic tracking-widest text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-indigo-600" /> Genel Kurallar
            </h3>
            
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700 uppercase italic">AI Analizi</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase italic">Otomatik Risk Değerlendirmesi</p>
                </div>
                <button 
                  onClick={() => setSettings({...settings, aiAnalysisEnabled: !settings.aiAnalysisEnabled})}
                  className={clsx(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-all",
                    settings.aiAnalysisEnabled ? "bg-indigo-600" : "bg-slate-200"
                  )}
                >
                  <span className={clsx("inline-block h-4 w-4 transform rounded-full bg-white transition-all", settings.aiAnalysisEnabled ? "translate-x-6" : "translate-x-1")} />
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Hatırlatma Gün Sayısı</label>
                <input 
                  type="number" 
                  value={settings.reminderDays} 
                  onChange={(e) => setSettings({...settings, reminderDays: parseInt(e.target.value)})}
                  className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-xs font-black italic focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Yakıt Uyarı KM</label>
                <input 
                  type="number" 
                  value={settings.fuelAlertKm} 
                  onChange={(e) => setSettings({...settings, fuelAlertKm: parseInt(e.target.value)})}
                  className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 text-xs font-black italic focus:ring-2 focus:ring-indigo-600 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-indigo-600 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
             <div className="flex items-center gap-3 mb-6">
                <ShieldCheck className="w-6 h-6 text-indigo-200" />
                <h3 className="text-sm font-black uppercase italic tracking-widest">Bilgi</h3>
             </div>
             <p className="text-xs font-bold leading-relaxed italic opacity-90">
               Buradaki ayarlar tüm şirket çalışanlarına gidecek mailleri ve sistemin otomatik oluşturacağı bildirimleri kontrol eder.
             </p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-10">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black italic uppercase tracking-tighter text-slate-900 flex items-center gap-3">
                  <Mail className="w-6 h-6 text-indigo-600" /> Mail Şablonları
                </h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mt-1 ml-9">Kurumsal Dil ve Otomatik Değişkenler</p>
              </div>
              <button 
                onClick={handleSave} 
                disabled={saving}
                className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                Ayarları Kaydet
              </button>
            </div>

            <div className="space-y-8">
              {templates.map((tpl) => (
                <div key={tpl.type} className="p-8 bg-slate-50/50 rounded-[2.5rem] border border-slate-100 space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase italic text-indigo-600 tracking-wider bg-indigo-50 px-4 py-1.5 rounded-xl border border-indigo-100">
                      {tpl.type.replace(/_/g, ' ')}
                    </span>
                    <button 
                      onClick={() => updateTemplate(tpl.type, "isActive", !tpl.isActive)}
                      className={clsx(
                        "text-[9px] font-black uppercase italic px-3 py-1 rounded-lg border transition-all",
                        tpl.isActive ? "bg-emerald-50 text-emerald-600 border-emerald-100" : "bg-slate-100 text-slate-400 border-slate-200"
                      )}
                    >
                      {tpl.isActive ? "AKTİF" : "PASİF"}
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Konu Satırı</label>
                      <input 
                        type="text" 
                        value={tpl.subject} 
                        onChange={(e) => updateTemplate(tpl.type, "subject", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-6 py-4 text-xs font-black italic focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest italic ml-1">Mail İçeriği</label>
                      <textarea 
                        rows={4}
                        value={tpl.body} 
                        onChange={(e) => updateTemplate(tpl.type, "body", e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-6 py-4 text-xs font-bold italic focus:ring-2 focus:ring-indigo-600 outline-none transition-all resize-none"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-slate-400 font-bold uppercase italic px-1">
                      <Info className="w-3 h-3" />
                      Değişkenler: {"{{PLATE}}, {{NAME}}, {{DATE}}, {{MODEL}}, {{DETAIL}}"}
                    </div>
                  </div>
                </div>
              ))}

              {templates.length === 0 && (
                <div className="text-center py-20 bg-slate-50 rounded-[3rem] border-2 border-dashed border-slate-200">
                   <p className="text-slate-400 font-black italic uppercase tracking-widest text-[10px]">Henüz bir şablon oluşturulmamış.</p>
                </div>
              )}
            </div>
          </div>

          {/* Fuel Card Integration Section */}
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-10 mt-8">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-xl font-black italic uppercase tracking-tighter text-slate-900 flex items-center gap-3">
                  <CreditCard className="w-6 h-6 text-emerald-600" /> Yakıt Kartı Entegrasyonu
                </h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic mt-1 ml-9">Otomatik Yakıt Verisi Aktarımı</p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleSync('Shell')}
                  className="px-6 py-3 bg-emerald-50 text-emerald-600 rounded-xl text-[9px] font-black uppercase italic hover:bg-emerald-100 transition-all flex items-center gap-2"
                >
                  <RefreshCw className="w-3 h-3" /> Şimdi Senkronize Et
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100 space-y-4">
                  <h4 className="text-[10px] font-black uppercase italic text-slate-400 tracking-widest">Entegrasyon Durumu</h4>
                  <div className="flex items-center gap-3">
                     <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                     <span className="text-xs font-black text-slate-900 italic uppercase">Aktif Bağlantı</span>
                  </div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase italic">Son Senkronizasyon: Bugün 10:45</p>
               </div>

               <div className="p-8 bg-indigo-50 rounded-[2.5rem] border border-indigo-100 space-y-4">
                  <h4 className="text-[10px] font-black uppercase italic text-indigo-400 tracking-widest">Sağlayıcı Ayarları</h4>
                  <select className="w-full bg-white border-none rounded-xl px-4 py-2 text-[10px] font-black italic focus:ring-2 focus:ring-indigo-600 outline-none uppercase">
                     <option>Shell Taşıt Tanıma</option>
                     <option>Opet Otobil</option>
                     <option>Petrol Ofisi Auto-Matic</option>
                  </select>
               </div>
            </div>

            <div className="space-y-4">
               <div className="flex items-center justify-between px-2">
                  <h4 className="text-[10px] font-black uppercase italic text-slate-400 tracking-widest">Kayıtlı Yakıt Kartları</h4>
                  <button className="flex items-center gap-1 text-[9px] font-black text-indigo-600 uppercase italic hover:underline">
                     <Plus className="w-3 h-3" /> Yeni Kart Ekle
                  </button>
               </div>
               
               <div className="overflow-hidden rounded-3xl border border-slate-100">
                  <table className="w-full text-left border-collapse">
                     <thead className="bg-slate-50">
                        <tr>
                           <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase italic">Araç</th>
                           <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase italic">Kart No</th>
                           <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase italic">Durum</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50">
                        <tr className="hover:bg-slate-50/50 transition-colors">
                           <td className="px-6 py-4 text-[10px] font-black text-slate-900 italic">34 MEL 123</td>
                           <td className="px-6 py-4 text-[10px] font-bold text-slate-600">7000 **** 1234</td>
                           <td className="px-6 py-4">
                              <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[8px] font-black uppercase">AKTİF</span>
                           </td>
                        </tr>
                        <tr className="hover:bg-slate-50/50 transition-colors">
                           <td className="px-6 py-4 text-[10px] font-black text-slate-900 italic">34 LOG 999</td>
                           <td className="px-6 py-4 text-[10px] font-bold text-slate-600">7000 **** 5678</td>
                           <td className="px-6 py-4">
                              <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[8px] font-black uppercase">AKTİF</span>
                           </td>
                        </tr>
                     </tbody>
                  </table>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
