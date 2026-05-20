"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Zap, Trophy, Car, Image as ImageIcon, Loader2, Sparkles, RefreshCw } from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";

export default function LoaderConfigPage() {
  const { data: session } = useSession();
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [loaderIcon, setLoaderIcon] = useState<string>("default");
  const [applyAll, setApplyAll] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";

  // Fetch tenants (companies)
  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await fetch("/api/admin/tenants");
        if (res.ok) {
          const data = await res.json();
          setTenants(data.tenants || []);
          if (data.tenants && data.tenants.length > 0) {
            // Default to user's own tenant or first tenant in list
            const userTenantId = (session?.user as any)?.tenantId;
            const defaultId = userTenantId || data.tenants[0].id;
            setSelectedTenantId(defaultId);
          }
        }
      } catch (err) {
        console.error("Şirket listesi yüklenirken hata:", err);
      } finally {
        setInitialLoading(false);
      }
    };

    if (session) {
      fetchTenants();
    }
  }, [session]);

  // Fetch settings when tenant selection changes
  useEffect(() => {
    const fetchSettings = async () => {
      if (!selectedTenantId) return;
      try {
        const url = isSuperAdmin 
          ? `/api/admin/tenant-settings?tenantId=${selectedTenantId}` 
          : "/api/admin/tenant-settings";
        const res = await fetch(url);
        if (res.ok) {
          const settings = await res.json();
          setLoaderIcon(settings.loaderIcon || "default");
        }
      } catch (err) {
        console.error("Ayarlar yüklenirken hata:", err);
      }
    };

    if (selectedTenantId) {
      fetchSettings();
    }
  }, [selectedTenantId, isSuperAdmin]);

  const handleSave = async () => {
    setLoading(true);
    try {
      let url = isSuperAdmin 
        ? `/api/admin/tenant-settings?tenantId=${selectedTenantId}` 
        : "/api/admin/tenant-settings";
      
      if (isSuperAdmin && applyAll) {
        url += "&applyAll=true";
      }

      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loaderIcon }),
      });

      if (res.ok) {
        toast.success("Yükleyici animasyon ayarı başarıyla kaydedildi!");
        // Dispatch event so layout top loader updates instantly if applicable
        window.dispatchEvent(new CustomEvent("loaderSettingsUpdated"));
      } else {
        toast.error("Ayarlar kaydedilirken hata oluştu.");
      }
    } catch (err) {
      toast.error("Sistem hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] text-slate-400">
        <Loader2 className="w-10 h-10 animate-spin text-indigo-600 mb-3" />
        <p className="text-sm">Ayarlar yükleniyor...</p>
      </div>
    );
  }

  const iconOptions = [
    {
      id: "default",
      name: "Sade Parlama (Varsayılan)",
      desc: "İlerleme çubuğunun ucunda sade ve şık bir parlayan nokta görünür.",
      icon: <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.6)]" />,
    },
    {
      id: "ball",
      name: "Kupa / Altın Top",
      desc: "İlerleme çubuğunun önünde dönen altın bir kupa ikonu akar.",
      icon: (
        <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center shadow-lg text-white animate-spin">
          <Trophy className="w-4 h-4" />
        </div>
      ),
    },
    {
      id: "car",
      name: "Spor Araba",
      desc: "Sayfa yüklenirken ilerleme çubuğunun önünde zıplayan bir araba akar.",
      icon: (
        <div className="w-9 h-9 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce">
          <Car className="w-6 h-6" />
        </div>
      ),
    },
    {
      id: "logo",
      name: "Şirket Logosu",
      desc: "Şirketin kendi yüklediği logosu barın ucunda animasyonlu olarak akar.",
      icon: (
        <div className="w-8 h-8 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow-md animate-pulse">
          <ImageIcon className="w-5 h-5 text-indigo-500" />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="YÜKLEYİCİ ANİMASYONU"
          subtitle="Sayfa geçişlerinde üst tarafta akan ilerleme çubuğunun (loader) önündeki simgeyi ve animasyonu kişiselleştirin."
          icon={<Zap className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="max-w-3xl bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6">
        
        {/* Şirket Seçici (Yalnızca Super Admin için) */}
        {isSuperAdmin && (
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Düzenlenecek Şirket (Tenant)
            </label>
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-slate-800 dark:text-slate-200 font-bold text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* İkon Seçim Kartları */}
        <div className="space-y-4">
          <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Yükleyici Simge Seçenekleri
          </label>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {iconOptions.map((opt) => (
              <div
                key={opt.id}
                onClick={() => setLoaderIcon(opt.id)}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all cursor-pointer select-none group ${
                  loaderIcon === opt.id
                    ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20"
                    : "border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10"
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm shrink-0 border border-slate-100 dark:border-white/5 group-hover:scale-105 transition-transform">
                  {opt.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">{opt.name}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{opt.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Canlı Önizleme Alanı */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 text-indigo-500/20 pointer-events-none">
            <Sparkles className="w-20 h-20 rotate-12" />
          </div>
          
          <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Canlı Önizleme (Simülasyon)
          </h4>
          
          <div className="relative h-4 bg-slate-200/50 dark:bg-white/10 rounded-full w-full overflow-hidden mt-2">
            {/* Animasyonlu Bar */}
            <div 
              className="absolute left-0 top-0 bottom-0 bg-indigo-600 rounded-full flex items-center transition-all duration-[3000ms] ease-out animate-[demoProgress_4s_infinite]"
              style={{ width: "70%" }}
            >
              {/* İkon */}
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 flex items-center justify-center">
                {loaderIcon === "ball" && (
                  <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center shadow-lg text-white animate-spin">
                    <Trophy className="w-3.5 h-3.5" />
                  </div>
                )}
                {loaderIcon === "car" && (
                  <div className="w-8 h-8 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce">
                    <Car className="w-5 h-5" />
                  </div>
                )}
                {loaderIcon === "logo" && (
                  <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow-md animate-pulse">
                    <ImageIcon className="w-4 h-4 text-indigo-500" />
                  </div>
                )}
                {loaderIcon === "default" && (
                  <div className="w-3 h-3 bg-indigo-600 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                )}
              </div>
            </div>
          </div>
          
          <p className="text-[10px] text-slate-400 font-medium italic mt-1">
            * Sayfa geçişlerinde yukarıdaki simülasyona benzer şekilde ikon çubuğun ucunda akacaktır.
          </p>
        </div>

        {/* Super Admin Toplu Güncelleme Seçeneği */}
        {isSuperAdmin && (
          <div className="flex items-center gap-3 p-3 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl border border-amber-100/30">
            <input
              type="checkbox"
              id="applyAll"
              checked={applyAll}
              onChange={(e) => setApplyAll(e.target.checked)}
              className="w-4.5 h-4.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
            />
            <label htmlFor="applyAll" className="text-xs font-bold text-amber-800 dark:text-amber-400 cursor-pointer">
              Tüm Şirketlere Uygula (Bu ayarı sistemdeki tüm şirketler için varsayılan yapar)
            </label>
          </div>
        )}

        {/* Kaydet Butonu */}
        <div className="flex justify-end pt-2">
          <button
            onClick={handleSave}
            disabled={loading}
            className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:bg-indigo-400 transition-all shadow-lg shadow-indigo-100/30 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                KAYDEDİLİYOR...
              </>
            ) : (
              "AYARLARI KAYDET"
            )}
          </button>
        </div>

      </div>

      {/* Demo CSS keyframes animation */}
      <style jsx global>{`
        @keyframes demoProgress {
          0% { width: 0%; }
          70% { width: 80%; }
          100% { width: 80%; }
        }
      `}</style>
    </div>
  );
}
