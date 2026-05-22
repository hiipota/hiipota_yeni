"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  ArrowLeft, Save, Mail, Bell, 
  Shield, Zap, Globe, ChevronRight,
  Info, Check, Calendar, Users
} from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function ProjectSettingsPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({
    yeni_gorev_konu: "",
    yeni_gorev_body: "",
    gecikme_konu: "",
    gecikme_body: "",
    tamamlandi_konu: "",
    tamamlandi_body: "",
    mention_konu: "",
    mention_body: "",
    ai_destegi_aktif: true,
    zaman_cizelgesi_aktif: true,
    ekip_yuk_analizi_aktif: true,
    dosya_paylasimi_aktif: true
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/projects/settings/mail");
        if (res.ok) {
          const data = await res.json();
          setSettings(prev => ({ ...prev, ...data }));
        }
      } catch (err) {
        toast.error("Ayarlar yüklenemedi");
      } finally {
        setLoading(false);
      }
    };
    if (session) fetchSettings();
  }, [session]);

  const handleSave = async () => {
    try {
      const res = await fetch("/api/projects/settings/mail", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi");
      }
    } catch (err) {
      toast.error("Kaydedilemedi");
    }
  };

  if (loading) return <div className="p-20 text-center animate-pulse font-black text-slate-400 dark:text-slate-500 uppercase italic tracking-widest bg-slate-50 dark:bg-slate-950 min-h-screen">AYARLAR YÜKLENİYOR...</div>;

  return (
    <div className="max-w-5xl mx-auto p-8 space-y-10 pb-32 min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-500">
       <div className="flex items-center gap-6">
          <button 
            onClick={() => router.back()}
            className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/5 flex items-center justify-center text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
             <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase italic tracking-tighter">PROJE MODÜL AYARLARI</h1>
             <p className="text-slate-500 dark:text-slate-400 font-medium italic">E-posta şablonları ve modül özellik yönetimi.</p>
          </div>
       </div>

       {/* Feature Toggles Section */}
       <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-200/60 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-8 bg-indigo-600 flex items-center justify-between text-white">
             <div className="flex items-center gap-3">
                <Shield className="w-5 h-5" />
                <h2 className="text-lg font-black uppercase italic tracking-tight">MODÜL ÖZELLİKLERİ</h2>
             </div>
             <div className="px-4 py-1 bg-white/20 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/20 italic">ADMIN KONTROLÜ</div>
          </div>
          
          <div className="p-10 grid grid-cols-1 md:grid-cols-2 gap-8">
             {[
               { key: "ai_destegi_aktif", label: "Yapay Zeka (AI) Desteği", desc: "Görev özetleme ve raporlama için AI asistanını aktif eder.", icon: <Zap /> },
               { key: "zaman_cizelgesi_aktif", label: "Zaman Çizelgesi (Timeline)", desc: "Projelerin takvim üzerindeki dağılımını gösterir.", icon: <Calendar /> },
               { key: "ekip_yuk_analizi_aktif", label: "Ekip Yük Analizi", desc: "Personel bazlı kapasite ve doluluk oranlarını hesaplar.", icon: <Users /> },
               { key: "dosya_paylasimi_aktif", label: "Dosya & Döküman Sistemi", desc: "Proje ve görev bazlı dosya yükleme özelliğini aktif eder.", icon: <Globe /> },
             ].map((feature) => (
               <div key={feature.key} className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-white/5 hover:border-indigo-200 dark:hover:border-indigo-500/30 transition-all group">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors shrink-0 [&>svg]:w-5 [&>svg]:h-5">
                        {feature.icon}
                     </div>
                     <div>
                        <div className="text-[11px] font-black uppercase italic text-slate-900 dark:text-white">{feature.label}</div>
                        <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-tighter mt-0.5">{feature.desc}</div>
                     </div>
                  </div>
                  <button 
                    onClick={() => setSettings({...settings, [feature.key]: !settings[feature.key as keyof typeof settings]})}
                    className={clsx(
                      "w-14 h-8 rounded-full relative transition-all duration-300 shrink-0",
                      settings[feature.key as keyof typeof settings] ? "bg-indigo-600" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  >
                     <div className={clsx(
                       "absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-md",
                       settings[feature.key as keyof typeof settings] ? "left-7" : "left-1"
                     )} />
                  </button>
               </div>
             ))}
          </div>
       </div>

       <div className="bg-white dark:bg-slate-900 rounded-[3rem] border border-slate-200/60 dark:border-white/5 overflow-hidden shadow-sm">
          <div className="p-8 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-100 dark:border-white/5 flex items-center gap-3">
             <Mail className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
             <h2 className="text-lg font-black text-slate-800 dark:text-white uppercase italic tracking-tight">E-POSTA BİLDİRİM ŞABLONLARI</h2>
          </div>
          
          <div className="p-10 space-y-12">
             {/* Template Section */}
             <div className="space-y-8">
                <div className="flex items-start gap-4">
                   <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 font-black">1</div>
                   <div className="flex-1 space-y-4">
                      <h3 className="font-black text-slate-900 dark:text-white uppercase italic text-sm">YENİ GÖREV ATAMASI</h3>
                      <div className="grid grid-cols-1 gap-4">
                         <input 
                           placeholder="Konu Satırı"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.yeni_gorev_konu}
                           onChange={(e) => setSettings({...settings, yeni_gorev_konu: e.target.value})}
                         />
                         <textarea 
                           placeholder="E-posta İçeriği"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm h-32 text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.yeni_gorev_body}
                           onChange={(e) => setSettings({...settings, yeni_gorev_body: e.target.value})}
                         />
                      </div>
                      <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-500/20 flex items-start gap-3">
                         <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                         <p className="text-[10px] text-amber-700 dark:text-amber-300 font-bold leading-relaxed">
                           Kullanılabilir Değişkenler: <code className="bg-white dark:bg-slate-800 px-1 rounded">{"{gorev_adi}"}</code>, <code className="bg-white dark:bg-slate-800 px-1 rounded">{"{proje_adi}"}</code>, <code className="bg-white dark:bg-slate-800 px-1 rounded">{"{kullanici_adi}"}</code>
                         </p>
                      </div>
                   </div>
                </div>

                <div className="flex items-start gap-4">
                   <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 font-black">2</div>
                   <div className="flex-1 space-y-4">
                      <h3 className="font-black text-slate-900 dark:text-white uppercase italic text-sm">GECİKEN GÖREV UYARISI</h3>
                      <div className="grid grid-cols-1 gap-4">
                         <input 
                           placeholder="Konu Satırı"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.gecikme_konu}
                           onChange={(e) => setSettings({...settings, gecikme_konu: e.target.value})}
                         />
                         <textarea 
                           placeholder="E-posta İçeriği"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm h-32 text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.gecikme_body}
                           onChange={(e) => setSettings({...settings, gecikme_body: e.target.value})}
                         />
                      </div>
                   </div>
                </div>

                <div className="flex items-start gap-4">
                   <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0 font-black">3</div>
                   <div className="flex-1 space-y-4">
                      <h3 className="font-black text-slate-900 dark:text-white uppercase italic text-sm">GÖREV TAMAMLANDI BİLDİRİMİ</h3>
                      <div className="grid grid-cols-1 gap-4">
                         <input 
                           placeholder="Konu Satırı"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.tamamlandi_konu}
                           onChange={(e) => setSettings({...settings, tamamlandi_konu: e.target.value})}
                         />
                         <textarea 
                           placeholder="E-posta İçeriği"
                           className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-white/5 rounded-2xl outline-none focus:border-indigo-600 dark:focus:border-indigo-500 font-bold transition-all text-sm h-32 text-slate-900 dark:text-white placeholder:text-slate-400"
                           value={settings.tamamlandi_body}
                           onChange={(e) => setSettings({...settings, tamamlandi_body: e.target.value})}
                         />
                      </div>
                   </div>
                </div>
             </div>

             <button 
               onClick={handleSave}
               className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2rem] font-black text-sm shadow-2xl shadow-indigo-600/30 transition-all uppercase tracking-widest italic flex items-center justify-center gap-3"
             >
                <Save className="w-5 h-5" /> TÜM AYARLARI GÜNCELLE
             </button>
          </div>
       </div>
    </div>
  );
}
