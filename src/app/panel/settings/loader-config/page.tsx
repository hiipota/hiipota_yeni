"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Zap, Trophy, Car, Image as ImageIcon, Loader2, Sparkles, RefreshCw,
  Rocket, Flame, Heart, Star, Plane, Ghost, Orbit, User as UserIcon
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";

export default function LoaderConfigPage() {
  const { data: session } = useSession();
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [loaderIcon, setLoaderIcon] = useState<string>("default");
  const [allowProfilePhoto, setAllowProfilePhoto] = useState<boolean>(false);
  const [applyAll, setApplyAll] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await fetch("/api/admin/tenants");
        if (res.ok) {
          const data = await res.json();
          setTenants(data.tenants || []);
          if (data.tenants && data.tenants.length > 0) {
            const userTenantId = (session?.user as any)?.tenantId;
            const defaultId = userTenantId || data.tenants[0].id;
            setSelectedTenantId(defaultId);
          }
        }
      } catch (err) {
        console.error("Hata:", err);
      } finally {
        setInitialLoading(false);
      }
    };
    if (session) fetchTenants();
  }, [session]);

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
          setAllowProfilePhoto(settings.loaderAllowProfilePhoto || false);
        }
      } catch (err) {
        console.error("Ayarlar yüklenemedi:", err);
      }
    };
    if (selectedTenantId) fetchSettings();
  }, [selectedTenantId, isSuperAdmin]);

  const handleSave = async () => {
    setLoading(true);
    try {
      let url = isSuperAdmin
        ? `/api/admin/tenant-settings?tenantId=${selectedTenantId}`
        : "/api/admin/tenant-settings";
      if (isSuperAdmin && applyAll) url += "&applyAll=true";

      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loaderIcon, loaderAllowProfilePhoto: allowProfilePhoto }),
      });
      if (res.ok) {
        toast.success("Yükleyici animasyon ayarı başarıyla kaydedildi!");
        window.dispatchEvent(new CustomEvent("loaderSettingsUpdated"));
      } else {
        toast.error("Kaydetme hatası oluştu.");
      }
    } catch {
      toast.error("Sistem hatası.");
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
      name: "Sade Parlama",
      desc: "Çubuğun ucunda şık bir parlayan nokta.",
      category: "Klasik",
      icon: <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.6)]" />,
    },
    {
      id: "ball",
      name: "Altın Kupa",
      desc: "Dönen altın bir kupa ikonu.",
      category: "Klasik",
      icon: (
        <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center shadow-lg text-white animate-spin">
          <Trophy className="w-4 h-4" />
        </div>
      ),
    },
    {
      id: "car",
      name: "Spor Araba",
      desc: "Zıplayan bir spor araba.",
      category: "Klasik",
      icon: (
        <div className="w-9 h-9 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce">
          <Car className="w-6 h-6" />
        </div>
      ),
    },
    {
      id: "logo",
      name: "Şirket Logosu",
      desc: "Şirketinizin yüklediği logo.",
      category: "Klasik",
      icon: (
        <div className="w-8 h-8 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow-md animate-pulse">
          <ImageIcon className="w-5 h-5 text-indigo-500" />
        </div>
      ),
    },
    {
      id: "profilePhoto",
      name: "Kullanıcı Profil Fotoğrafı",
      desc: "Giriş yapan kişinin profil fotoğrafı çubuğun ucunda akar.",
      category: "Kişisel",
      icon: (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg text-white animate-pulse border-2 border-white">
          <UserIcon className="w-4 h-4" />
        </div>
      ),
    },
    {
      id: "rocket",
      name: "Roket Fırlatma",
      desc: "Kırmızı alevli bir roket hızla ilerler.",
      category: "Premium",
      icon: (
        <div className="w-8 h-8 text-orange-500 flex items-center justify-center drop-shadow-md animate-bounce">
          <Rocket className="w-5 h-5 rotate-45" />
        </div>
      ),
    },
    {
      id: "flame",
      name: "Alev Topu",
      desc: "Yanarak ilerleyen ateş topu efekti.",
      category: "Premium",
      icon: (
        <div className="w-8 h-8 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow-lg text-white animate-pulse">
          <Flame className="w-4 h-4" />
        </div>
      ),
    },
    {
      id: "heart",
      name: "Nabız Kalp",
      desc: "Atan bir kalp simgesi ile yükleme.",
      category: "Premium",
      icon: (
        <div className="w-8 h-8 text-pink-500 flex items-center justify-center drop-shadow-md animate-ping">
          <Heart className="w-5 h-5 fill-pink-500" />
        </div>
      ),
    },
    {
      id: "star",
      name: "Parlayan Yıldız",
      desc: "Dönerek parlayan bir yıldız.",
      category: "Premium",
      icon: (
        <div className="w-8 h-8 text-yellow-500 flex items-center justify-center drop-shadow-md animate-spin">
          <Star className="w-5 h-5 fill-yellow-400" />
        </div>
      ),
    },
    {
      id: "plane",
      name: "Uçak",
      desc: "Gökyüzünde süzülen bir uçak.",
      category: "Premium",
      icon: (
        <div className="w-8 h-8 text-sky-500 flex items-center justify-center drop-shadow-md animate-bounce">
          <Plane className="w-5 h-5 -rotate-12" />
        </div>
      ),
    },
    {
      id: "ghost",
      name: "Hayalet (Pac-Man)",
      desc: "Eğlenceli bir hayalet emojisi.",
      category: "Eğlenceli",
      icon: (
        <div className="w-8 h-8 text-violet-500 flex items-center justify-center drop-shadow-md animate-bounce">
          <Ghost className="w-5 h-5" />
        </div>
      ),
    },
    {
      id: "orbit",
      name: "Yörünge Atom",
      desc: "Dönen bir atom/yörünge simgesi.",
      category: "Eğlenceli",
      icon: (
        <div className="w-8 h-8 text-cyan-500 flex items-center justify-center drop-shadow-md animate-spin">
          <Orbit className="w-5 h-5" />
        </div>
      ),
    },
  ];

  const categories = ["Klasik", "Kişisel", "Premium", "Eğlenceli"];

  const renderPreviewIcon = () => {
    switch (loaderIcon) {
      case "ball":
        return <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center shadow-lg text-white animate-spin"><Trophy className="w-3.5 h-3.5" /></div>;
      case "car":
        return <div className="w-8 h-8 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce"><Car className="w-5 h-5" /></div>;
      case "logo":
        return <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow-md animate-pulse"><ImageIcon className="w-4 h-4 text-indigo-500" /></div>;
      case "profilePhoto":
        return <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg animate-pulse border-2 border-white"><UserIcon className="w-3.5 h-3.5" /></div>;
      case "rocket":
        return <div className="w-7 h-7 text-orange-500 flex items-center justify-center drop-shadow-md animate-bounce"><Rocket className="w-4 h-4 rotate-45" /></div>;
      case "flame":
        return <div className="w-7 h-7 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow-lg text-white animate-pulse"><Flame className="w-3.5 h-3.5" /></div>;
      case "heart":
        return <div className="w-7 h-7 text-pink-500 flex items-center justify-center animate-ping"><Heart className="w-4 h-4 fill-pink-500" /></div>;
      case "star":
        return <div className="w-7 h-7 text-yellow-500 flex items-center justify-center animate-spin"><Star className="w-4 h-4 fill-yellow-400" /></div>;
      case "plane":
        return <div className="w-7 h-7 text-sky-500 flex items-center justify-center animate-bounce"><Plane className="w-4 h-4 -rotate-12" /></div>;
      case "ghost":
        return <div className="w-7 h-7 text-violet-500 flex items-center justify-center animate-bounce"><Ghost className="w-4 h-4" /></div>;
      case "orbit":
        return <div className="w-7 h-7 text-cyan-500 flex items-center justify-center animate-spin"><Orbit className="w-4 h-4" /></div>;
      default:
        return <div className="w-3 h-3 bg-indigo-600 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.8)]" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner
          title="YÜKLEYİCİ ANİMASYONU"
          subtitle="Sayfa geçişlerinde üst tarafta akan ilerleme çubuğunun önündeki simgeyi ve animasyonu kişiselleştirin."
          icon={<Zap className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <div className="max-w-4xl bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-white/5 shadow-sm space-y-6">

        {/* Şirket Seçici (Super Admin) */}
        {isSuperAdmin && (
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Düzenlenecek Şirket
            </label>
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-slate-800 dark:text-slate-200 font-bold text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.slug})</option>
              ))}
            </select>
          </div>
        )}

        {/* Kategorilere göre animasyon seçenekleri */}
        {categories.map((cat) => {
          const items = iconOptions.filter((o) => o.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat} className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.15em]">
                  {cat} Animasyonlar
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {items.map((opt, idx) => (
                  <div
                    key={opt.id}
                    onClick={() => setLoaderIcon(opt.id)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer select-none group animate-stagger-item ${
                      loaderIcon === opt.id
                        ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/20 shadow-md shadow-indigo-100/50"
                        : "border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10 hover:shadow-sm"
                    }`}
                    style={{ animationDelay: `${idx * 60}ms` }}
                  >
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-sm shrink-0 border border-slate-100 dark:border-white/5 group-hover:scale-110 transition-transform">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 leading-tight">{opt.name}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed truncate">{opt.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Profil Fotoğrafı İzni (Yalnızca admin) */}
        {(isSuperAdmin || isCompanyAdmin) && (
          <div className="p-4 bg-violet-50/50 dark:bg-violet-950/10 rounded-2xl border border-violet-100/30 space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="allowProfilePhoto"
                checked={allowProfilePhoto}
                onChange={(e) => setAllowProfilePhoto(e.target.checked)}
                className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="allowProfilePhoto" className="text-xs font-bold text-violet-800 dark:text-violet-400 cursor-pointer">
                Kullanıcıların profil fotoğrafını yükleyici çubuğunda göster
              </label>
            </div>
            <p className="text-[10px] text-slate-400 italic ml-7 leading-relaxed">
              Bu seçenek aktifken ve animasyon tipi &quot;Kullanıcı Profil Fotoğrafı&quot; seçiliyken, her kullanıcı kendi profil fotoğrafını ilerleme çubuğunun ucunda görecektir.
            </p>
          </div>
        )}

        {/* Canlı Önizleme */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 text-indigo-500/20 pointer-events-none">
            <Sparkles className="w-20 h-20 rotate-12" />
          </div>
          <h4 className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Canlı Önizleme
          </h4>
          <div className="relative h-4 bg-slate-200/50 dark:bg-white/10 rounded-full w-full overflow-hidden mt-2">
            <div
              className="absolute left-0 top-0 bottom-0 bg-indigo-600 rounded-full flex items-center"
              style={{ width: "70%", animation: "demoProgress 4s infinite" }}
            >
              <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 flex items-center justify-center">
                {renderPreviewIcon()}
              </div>
            </div>
          </div>
          <p className="text-[10px] text-slate-400 font-medium italic mt-1">
            * Sayfa geçişlerinde yukarıdaki simülasyona benzer şekilde ikon çubuğun ucunda akacaktır.
          </p>
        </div>

        {/* Toplu Güncelleme */}
        {isSuperAdmin && (
          <div className="flex items-center gap-3 p-3 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl border border-amber-100/30">
            <input type="checkbox" id="applyAll" checked={applyAll} onChange={(e) => setApplyAll(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer" />
            <label htmlFor="applyAll" className="text-xs font-bold text-amber-800 dark:text-amber-400 cursor-pointer">
              Tüm Şirketlere Uygula
            </label>
          </div>
        )}

        {/* Kaydet */}
        <div className="flex justify-end pt-2">
          <button onClick={handleSave} disabled={loading}
            className="px-8 py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 disabled:bg-indigo-400 transition-all shadow-lg shadow-indigo-100/30 flex items-center gap-2">
            {loading ? (<><Loader2 className="w-4 h-4 animate-spin" /> KAYDEDİLİYOR...</>) : "AYARLARI KAYDET"}
          </button>
        </div>
      </div>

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
