"use client";

import { useState, useEffect } from "react";
import { Settings2, Heart, Cake, Award, Save, Loader2, Building2, Mail } from "lucide-react";
import { toast } from "sonner";
import PremiumLoader from "@/components/PremiumLoader";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import TenantSelector from "@/components/TenantSelector";

export default function CompanySettingsPage() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const targetTenantId = searchParams.get("tenantId");
  
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [tenants, setTenants] = useState<{id: string, name: string}[]>([]);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then(res => res.json())
        .then(data => setTenants(data.tenants || []))
        .catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const effectiveTenantId = targetTenantId || (isSuperAdmin ? null : session?.user?.tenantId);
    
    if (!effectiveTenantId && isSuperAdmin) {
      setSettings(null);
      setLoading(false);
      return;
    }

    const url = effectiveTenantId ? `/api/admin/tenant-settings?tenantId=${effectiveTenantId}` : "/api/admin/tenant-settings";
    setLoading(true);
    fetch(url)
      .then(res => res.json())
      .then(data => {
        setSettings(data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Ayarlar yüklenemedi");
        setLoading(false);
      });
  }, [targetTenantId, isSuperAdmin, session?.user?.tenantId]);

  const handleSave = async () => {
    const effectiveTenantId = targetTenantId || (isSuperAdmin ? null : session?.user?.tenantId);
    if (!effectiveTenantId) return;

    setSaving(true);
    try {
      const url = effectiveTenantId ? `/api/admin/tenant-settings?tenantId=${effectiveTenantId}` : "/api/admin/tenant-settings";
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        toast.success("Ayarlar kaydedildi");
      } else {
        toast.error("Kaydedilemedi");
      }
    } catch (e) {
      toast.error("Hata oluştu");
    }
    setSaving(false);
  };

  if (loading) return <PremiumLoader />;

  const hc = settings?.happinessCorner || { showBirthdays: false, showAnniversaries: false };

  const updateHC = (key: string, value: boolean) => {
    setSettings({
      ...settings,
      happinessCorner: {
        ...hc,
        [key]: value
      }
    });
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3 italic uppercase tracking-tighter">
            <Settings2 className="w-8 h-8 text-indigo-600" />
            Şirket Ayarları
          </h1>
          <p className="text-slate-500 font-medium italic mt-2">Şirket geneli görünürlük ve modül tercihlerini yönetin.</p>
        </div>
        
        {isSuperAdmin && (
          <div className="bg-slate-900 p-2 rounded-[2rem] shadow-xl">
            <TenantSelector
              variant="banner"
              tenants={tenants}
              selectedTenantId={targetTenantId}
              syncToUrl
            />
          </div>
        )}
      </div>

      {!settings && isSuperAdmin ? (
        <div className="bg-white rounded-[3rem] p-12 text-center border-2 border-dashed border-slate-200">
           <Building2 className="w-16 h-16 mx-auto text-slate-200 mb-4" />
           <p className="font-black text-slate-400 italic uppercase tracking-widest">Ayarları yönetmek için bir şirket seçin</p>
        </div>
      ) : (
        <>
          <div className="grid gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Mutluluk Köşesi Ayarları */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden p-8">
             <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 shadow-inner">
                   <Heart className="w-6 h-6" />
                </div>
                <div>
                   <h2 className="text-lg font-black text-slate-800 italic uppercase leading-none">Mutluluk Köşesi</h2>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 italic">Dashboard Etkinlikleri</p>
                </div>
             </div>

             <div className="space-y-6">
                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all group">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                         <Cake className="w-5 h-5" />
                      </div>
                      <div>
                         <p className="text-sm font-black text-slate-700 italic uppercase">Doğum Günleri</p>
                         <p className="text-[10px] text-slate-400 font-bold italic">Personelin doğum günlerini dashboard'da göster.</p>
                      </div>
                   </div>
                   <button 
                     onClick={() => updateHC("showBirthdays", !hc.showBirthdays)}
                     className={`w-12 h-6 rounded-full transition-all relative ${hc.showBirthdays ? 'bg-emerald-500 shadow-lg shadow-emerald-200' : 'bg-slate-200'}`}
                   >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${hc.showBirthdays ? 'right-1' : 'left-1'}`}></div>
                   </button>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all group">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-500 shadow-sm group-hover:scale-110 transition-transform">
                         <Award className="w-5 h-5" />
                      </div>
                      <div>
                         <p className="text-sm font-black text-slate-700 italic uppercase">İş Yıldönümleri</p>
                         <p className="text-[10px] text-slate-400 font-bold italic">Personelin işe giriş yıldönümlerini dashboard'da göster.</p>
                      </div>
                   </div>
                   <button 
                     onClick={() => updateHC("showAnniversaries", !hc.showAnniversaries)}
                     className={`w-12 h-6 rounded-full transition-all relative ${hc.showAnniversaries ? 'bg-emerald-500 shadow-lg shadow-emerald-200' : 'bg-slate-200'}`}
                   >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${hc.showAnniversaries ? 'right-1' : 'left-1'}`}></div>
                   </button>
                </div>
             </div>
             
             {!hc.showBirthdays && !hc.showAnniversaries && (
               <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></div>
                  <p className="text-[10px] font-black text-rose-600 italic uppercase">Mutluluk köşesi şu an tüm personel için gizli.</p>
               </div>
             )}
            </div>

            {/* Kapasite Uyarı Ayarları */}
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden p-8">
             <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-500 shadow-inner">
                   <Building2 className="w-6 h-6" />
                </div>
                <div>
                   <h2 className="text-lg font-black text-slate-800 italic uppercase leading-none">Kapasite Uyarı Ayarları</h2>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 italic">Şirket Kapasitesi ve Bildirimler</p>
                </div>
             </div>

             <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all group gap-4">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-amber-500 shadow-sm group-hover:scale-110 transition-transform">
                         <Settings2 className="w-5 h-5" />
                      </div>
                      <div>
                         <p className="text-sm font-black text-slate-700 italic uppercase">Kapasite Uyarı Oranı (%)</p>
                         <p className="text-[10px] text-slate-400 font-bold italic">Personel sayısı bu orana ulaştığında uyarı gösterilir.</p>
                      </div>
                   </div>
                   <div className="flex items-center gap-2">
                     <input 
                       type="number" 
                       min="10" 
                       max="100"
                       value={settings.capacityWarningLimit ?? 85}
                       onChange={(e) => setSettings({ ...settings, capacityWarningLimit: parseInt(e.target.value) || 85 })}
                       className="w-20 px-3 py-1.5 text-xs font-bold text-indigo-600 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-center"
                     />
                     <span className="text-xs font-black text-slate-500">%</span>
                   </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-200 transition-all group">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-500 shadow-sm group-hover:scale-110 transition-transform">
                         <Mail className="w-5 h-5" />
                      </div>
                      <div>
                         <p className="text-sm font-black text-slate-700 italic uppercase">Limit Aşımında E-Posta Bildirimi</p>
                         <p className="text-[10px] text-slate-400 font-bold italic">Kapasite uyarı limitine ulaşıldığında süper admine mail gönderilsin.</p>
                      </div>
                   </div>
                   <button 
                     onClick={() => setSettings({ 
                       ...settings, 
                       capacityMailNotificationEnabled: settings.capacityMailNotificationEnabled !== false ? false : true 
                     })}
                     className={`w-12 h-6 rounded-full transition-all relative ${settings.capacityMailNotificationEnabled !== false ? 'bg-emerald-500 shadow-lg shadow-emerald-200' : 'bg-slate-200'}`}
                   >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${settings.capacityMailNotificationEnabled !== false ? 'right-1' : 'left-1'}`}></div>
                   </button>
                </div>
             </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
             <button 
               onClick={handleSave}
               disabled={saving}
               className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-[1.5rem] font-black text-sm uppercase italic tracking-widest shadow-xl shadow-indigo-200 hover:bg-indigo-700 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
             >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Ayarları Kaydet
             </button>
          </div>
        </>
      )}
    </div>
  );
}