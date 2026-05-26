"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Zap, Trophy, Car, Image as ImageIcon, Loader2, Sparkles, RefreshCw, Rocket, Flame, Heart, Star, Plane, Ghost, Orbit, User as UserIcon, Cat, Dog, Turtle, Rabbit,
  Volume2, Palette, Sliders, CheckCircle2
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";


const TurkishFlagIcon = ({ className = "w-5.5 h-5.5" }: { className?: string }) => {
  return (
    <div className={`relative rounded-full overflow-hidden flex items-center justify-center bg-[#e30a17] shrink-0 border border-red-700/20 shadow-[0_2px_5px_rgba(0,0,0,0.2)] ${className}`}>
      <svg viewBox="0 0 100 100" className="w-[85%] h-[85%] select-none pointer-events-none">
        <circle cx="45" cy="50" r="25" fill="#ffffff" />
        <circle cx="52.5" cy="50" r="20" fill="#e30a17" />
        <path 
          d="M 72.5,50 L 77.2,53.4 L 75.4,58.9 L 80.1,55.5 L 84.8,58.9 L 83,53.4 L 87.7,50 L 81.9,50 L 80.1,44.5 L 78.3,50 Z" 
          fill="#ffffff" 
          transform="rotate(-18 80.1 50)"
        />
      </svg>
    </div>
  );
};

export default function LoaderConfigPage() {
  const { data: session } = useSession();
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  
  // Tab control state: "style" | "icon" | "advanced"
  const [activeTab, setActiveTab] = useState<string>("style");

  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loaderIcon, setLoaderIcon] = useState<string>("logo");
  const [selectedIconCategory, setSelectedIconCategory] = useState<string>("Tümü");
  const [allowProfilePhoto, setAllowProfilePhoto] = useState<boolean>(false);
  const [loaderBarStyle, setLoaderBarStyle] = useState<string>("tr");
  const [loaderBarTrail, setLoaderBarTrail] = useState<boolean>(false);
  const [loaderSoundEnabled, setLoaderSoundEnabled] = useState<boolean>(false);
  const [loaderSpeed, setLoaderSpeed] = useState<string>("normal");
  const [applyAll, setApplyAll] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [initialLoading, setInitialLoading] = useState<boolean>(true);

  // Preview progress simulation
  const [previewProgress, setPreviewProgress] = useState(0);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";

  // Fetch tenants (for Super Admin)
  useEffect(() => {
    const fetchTenants = async () => {
      try {
        const res = await fetch("/api/admin/tenants?t=" + Date.now(), { cache: "no-store" });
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

  // Fetch settings for selected tenant
  useEffect(() => {
    const fetchSettings = async () => {
      if (!selectedTenantId) return;
      try {
        const url = isSuperAdmin
          ? "/api/admin/tenant-settings?tenantId=" + selectedTenantId
          : "/api/admin/tenant-settings";
        const res = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          const settings = await res.json();
          setLoaderIcon(settings.loaderIcon || "logo");
          setAllowProfilePhoto(settings.loaderAllowProfilePhoto || false);
          setLoaderBarStyle(settings.loaderBarStyle || "tr");
          setLoaderBarTrail(settings.loaderBarTrail || false);
          setLoaderSoundEnabled(settings.loaderSoundEnabled || false);
          setLoaderSpeed(settings.loaderSpeed || "normal");
        }
      } catch (err) {
        console.error("Ayarlar yüklenemedi:", err);
      }
    };
    if (selectedTenantId) fetchSettings();
  }, [selectedTenantId, isSuperAdmin]);

  // Fetch logo for live preview
  useEffect(() => {
    const fetchLogo = async () => {
      const tenantId = isSuperAdmin ? selectedTenantId : (session?.user as any)?.tenantId;
      if (!tenantId) return;
      try {
        const res = await fetch(`/api/admin/tenants?id=${tenantId}&t=${Date.now()}`, { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.tenants && data.tenants.length > 0) {
            setLogoUrl(data.tenants[0].logoUrl || null);
          } else {
            setLogoUrl(null);
          }
        }
      } catch (e) {
        console.error(e);
      }
    };
    if (session) fetchLogo();
  }, [selectedTenantId, session, isSuperAdmin]);
  

  // Dynamic preview loop logic to simulate progress bar and play sound at 100%
  useEffect(() => {
    const duration = loaderSpeed === "slow" ? 8000 : loaderSpeed === "fast" ? 2000 : 4000;
    const intervalTime = 50;
    const step = (100 / (duration / intervalTime));

    const interval = setInterval(() => {
      setPreviewProgress((prev) => {
        const next = prev + step;
        if (next >= 100) {
          if (loaderSoundEnabled) {
            playPreviewChime();
          }
          return 0;
        }
        return next;
      });
    }, intervalTime);

    return () => clearInterval(interval);
  }, [loaderSpeed, loaderSoundEnabled]);

  const playPreviewChime = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.15);
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch (e) {
      console.error("Chime error:", e);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      let url = isSuperAdmin
        ? "/api/admin/tenant-settings?tenantId=" + selectedTenantId
        : "/api/admin/tenant-settings";
      if (isSuperAdmin && applyAll) url += "&applyAll=true";

      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          loaderIcon, 
          loaderAllowProfilePhoto: allowProfilePhoto,
          loaderBarStyle,
          loaderBarTrail,
          loaderSoundEnabled,
          loaderSpeed
        }),
      });
      if (res.ok) {
        toast.success("Yükleyici ayarları başarıyla kaydedildi!");
        window.dispatchEvent(new CustomEvent("loaderSettingsUpdated"));
      } else {
        toast.error("Kaydetme hatasııı oluştu.");
      }
    } catch {
      toast.error("Sistem hatasııı.");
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

  const categories = ["Klasik", "Kişisel", "Premium", "Eğlenceli"];

    const iconOptions = [
    {
      id: "logo",
      name: "Şirket Logosu",
      desc: "Şirketinizin yüklediği logo. (Süper Admin için Türk Bayrağı)",
      category: "Klasik",
      icon: isSuperAdmin ? (
        <TurkishFlagIcon className="w-5.5 h-5.5" />
      ) : logoUrl ? (
        <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow animate-pulse">
          <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-0.5" />
        </div>
      ) : (
        <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow animate-pulse">
          <ImageIcon className="w-4 h-4 text-indigo-500" />
        </div>
      ),
    },
    {
      id: "flag_tr",
      name: "Türk Bayrağı",
      desc: "Kırmızı zemin üzerine beyaz ay-yıldızlı Türk bayrağı.",
      category: "Klasik",
      icon: <TurkishFlagIcon className="w-5.5 h-5.5" />,
    },
    {
      id: "cat",
      name: "Şirin Kedi",
      desc: "Miyavlayan şirin bir kedi simgesi.",
      category: "Hayvanlar",
      icon: (
        <div className="w-7 h-7 text-amber-600 flex items-center justify-center drop-shadow animate-bounce">
          <Cat className="w-4.5 h-4.5" />
        </div>
      ),
    },
    {
      id: "dog",
      name: "Şirin Köpek",
      desc: "Havlayan şirin bir köpek simgesi.",
      category: "Hayvanlar",
      icon: (
        <div className="w-7 h-7 text-indigo-500 flex items-center justify-center drop-shadow animate-pulse">
          <Dog className="w-4.5 h-4.5" />
        </div>
      ),
    },
    {
      id: "turtle",
      name: "Şirin Kaplumbağa",
      desc: "Yavaşça ilerleyen şirin bir kaplumbağa.",
      category: "Hayvanlar",
      icon: (
        <div className="w-7 h-7 text-emerald-500 flex items-center justify-center drop-shadow animate-bounce">
          <Turtle className="w-4.5 h-4.5" />
        </div>
      ),
    },
    {
      id: "rabbit",
      name: "Şirin Tavşan",
      desc: "Zıplayan sevimli bir tavşan simgesi.",
      category: "Hayvanlar",
      icon: (
        <div className="w-7 h-7 text-pink-400 flex items-center justify-center drop-shadow animate-bounce">
          <Rabbit className="w-4.5 h-4.5" />
        </div>
      ),
    },
    {
      id: "default",
      name: "Sade Parlama",
      desc: "Çubuğun ucunda şık bir parlayan nokta.",
      category: "Klasik",
      icon: <div className="w-3 h-3 bg-indigo-600 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />,
    },
    {
      id: "ball",
      name: "Altın Kupa",
      desc: "Dönen altın bir kupa ikonu.",
      category: "Klasik",
      icon: (
        <div className="w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center shadow text-white animate-spin">
          <Trophy className="w-3.5 h-3.5" />
        </div>
      ),
    },
    {
      id: "car",
      name: "Spor Araba",
      desc: "Zıplayan bir spor araba.",
      category: "Klasik",
      icon: (
        <div className="w-7 h-7 text-rose-500 flex items-center justify-center drop-shadow animate-bounce">
          <Car className="w-4.5 h-4.5" />
        </div>
      ),
    },
    {
      id: "profilePhoto",
      name: "Profil Fotoğrafı",
      desc: "Giriş yapan kişinin profil fotoğrafı.",
      category: "Kişisel",
      icon: (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow text-white animate-pulse border border-white">
          <UserIcon className="w-3.5 h-3.5" />
        </div>
      ),
    },
    {
      id: "rocket",
      name: "Roket Fırlatma",
      desc: "Kırmızı alevli bir roket.",
      category: "Premium",
      icon: (
        <div className="w-7 h-7 text-orange-500 flex items-center justify-center drop-shadow animate-bounce">
          <Rocket className="w-4 h-4 rotate-45" />
        </div>
      ),
    },
    {
      id: "flame",
      name: "Alev Topu",
      desc: "Yanarak ilerleyen ateş topu.",
      category: "Premium",
      icon: (
        <div className="w-7 h-7 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow text-white animate-pulse">
          <Flame className="w-3.5 h-3.5" />
        </div>
      ),
    },
    {
      id: "heart",
      name: "Nabız Kalp",
      desc: "Atan bir kalp simgesi.",
      category: "Premium",
      icon: (
        <div className="w-7 h-7 text-pink-500 flex items-center justify-center drop-shadow animate-ping">
          <Heart className="w-4 h-4 fill-pink-500" />
        </div>
      ),
    },
    {
      id: "star",
      name: "Parlayan Yıldız",
      desc: "Dönerek parlayan bir yıldız.",
      category: "Premium",
      icon: (
        <div className="w-7 h-7 text-yellow-500 flex items-center justify-center drop-shadow animate-spin">
          <Star className="w-4 h-4 fill-yellow-400" />
        </div>
      ),
    },
    {
      id: "plane",
      name: "Uçak",
      desc: "Gökyüzünde süzülen uçak.",
      category: "Premium",
      icon: (
        <div className="w-7 h-7 text-sky-500 flex items-center justify-center drop-shadow animate-bounce">
          <Plane className="w-4 h-4 -rotate-12" />
        </div>
      ),
    },
    {
      id: "ghost",
      name: "Hayalet",
      desc: "Eğlenceli hayalet simgesi.",
      category: "Eğlenceli",
      icon: (
        <div className="w-7 h-7 text-violet-500 flex items-center justify-center drop-shadow animate-bounce">
          <Ghost className="w-4 h-4" />
        </div>
      ),
    },
    {
      id: "orbit",
      name: "Yörünge",
      desc: "Dönen elektron yörüngesi.",
      category: "Eğlenceli",
      icon: (
        <div className="w-7 h-7 text-cyan-500 flex items-center justify-center drop-shadow animate-spin">
          <Orbit className="w-4 h-4" />
        </div>
      ),
    },
  ];

  const barStyleOptions = [
    {
      id: "tr",
      name: "Kırmızı - Beyaz (Türkiye)",
      desc: "Kırmızı-beyaz milli takım ve bayrak renklerinde akan şeritler.",
      style: {
        backgroundImage: "repeating-linear-gradient(45deg, #dc2626 0px, #dc2626 10px, #ffffff 10px, #ffffff 20px)",
        backgroundSize: "40px 40px",
      },
      previewClass: "animate-bar-stripes",
      badges: ["Milli", "Şeritli"]
    },
    {
      id: "default",
      name: "Sade Klasik (Mavi)",
      desc: "Sistemle uyumlu sade ve kurumsal indigo mavi dolgu.",
      style: {
        backgroundColor: "#4f46e5",
      },
      previewClass: "",
      badges: ["Klasik"]
    },
    {
      id: "gs",
      name: "Galatasaray (Sarı - Kırmızı)",
      desc: "Sarı ve kırmızı Galatasaray renklerinde akan şeritler.",
      style: {
        backgroundImage: "repeating-linear-gradient(45deg, #f59e0b 0px, #f59e0b 10px, #dc2626 10px, #dc2626 20px)",
        backgroundSize: "40px 40px",
      },
      previewClass: "animate-bar-stripes",
      badges: ["Spor", "Şeritli"]
    },
    {
      id: "fb",
      name: "Fenerbahçe (Sarı - Lacivert)",
      desc: "Sarı ve lacivert Fenerbahçe renklerinde akan şeritler.",
      style: {
        backgroundImage: "repeating-linear-gradient(45deg, #eab308 0px, #eab308 10px, #1e3a8a 10px, #1e3a8a 20px)",
        backgroundSize: "40px 40px",
      },
      previewClass: "animate-bar-stripes",
      badges: ["Spor", "Şeritli"]
    },
    {
      id: "bjk",
      name: "Beşiktaş (Siyah - Beyaz)",
      desc: "Siyah ve beyaz Beşiktaş renklerinde akan şeritler.",
      style: {
        backgroundImage: "repeating-linear-gradient(45deg, #000000 0px, #000000 10px, #ffffff 10px, #ffffff 20px)",
        backgroundSize: "40px 40px",
      },
      previewClass: "animate-bar-stripes",
      badges: ["Spor", "Şeritli"]
    },
    {
      id: "rainbow",
      name: "Gökkuşağı (Çok Renkli)",
      desc: "Sürekli renk geçişi sağlayan modern gökkuşağı akışı.",
      style: {
        backgroundImage: "linear-gradient(to right, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7)",
        backgroundSize: "200% auto",
      },
      previewClass: "animate-bar-rainbow",
      badges: ["Gradyan", "Renkli"]
    },
    {
      id: "neon",
      name: "Neon Işıltısı (Parlama)",
      desc: "Göz alıcı parlayan cyan ve pembe neon gradyan geçişi.",
      style: {
        backgroundImage: "linear-gradient(to right, #06b6d4, #3b82f6, #d946ef)",
        boxShadow: "0 0 12px rgba(6, 182, 212, 0.8), 0 0 4px rgba(217, 70, 239, 0.4)",
      },
      previewClass: "",
      badges: ["Neon", "Glow"]
    }
  ];

    const renderPreviewIcon = (isTrail = false) => {
    switch (loaderIcon) {
      case "flag_tr":
        return <TurkishFlagIcon className={isTrail ? "w-5 h-5" : "w-6.5 h-6.5"} />;
      case "cat":
        return <div className={`w-7 h-7 text-amber-600 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Cat className="w-4.5 h-4.5" /></div>;
      case "dog":
        return <div className={`w-7 h-7 text-indigo-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-pulse" : ""}`}><Dog className="w-4.5 h-4.5" /></div>;
      case "turtle":
        return <div className={`w-7 h-7 text-emerald-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Turtle className="w-4.5 h-4.5" /></div>;
      case "rabbit":
        return <div className={`w-7 h-7 text-pink-400 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Rabbit className="w-4.5 h-4.5" /></div>;
      case "ball":
        return <div className={"w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center shadow text-white " + (!isTrail ? "animate-spin" : "")}><Trophy className="w-3.5 h-3.5" /></div>;
      case "car":
        return <div className={"w-7 h-7 text-rose-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-bounce" : "")}><Car className="w-4 h-4" /></div>;
      case "logo":
        if (isSuperAdmin) {
          return <TurkishFlagIcon className={isTrail ? "w-5 h-5" : "w-6.5 h-6.5"} />;
        }
        if (logoUrl) {
          return (
            <div className={"w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow " + (!isTrail ? "animate-pulse" : "")}>
              <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-0.5" />
            </div>
          );
        }
        return (
          <div className={"w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow " + (!isTrail ? "animate-pulse" : "")}>
            <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
          </div>
        );
      case "profilePhoto":
        return (
          <div className={"w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow text-white border border-white " + (!isTrail ? "animate-pulse" : "")}>
            <UserIcon className="w-3.5 h-3.5" />
          </div>
        );
      case "rocket":
        return <div className={"w-7 h-7 text-orange-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-bounce" : "")}><Rocket className="w-3.5 h-3.5 rotate-45" /></div>;
      case "flame":
        return <div className={"w-7 h-7 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow text-white " + (!isTrail ? "animate-pulse" : "")}><Flame className="w-3.5 h-3.5" /></div>;
      case "heart":
        return <div className={"w-7 h-7 text-pink-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-ping" : "")}><Heart className="w-3.5 h-3.5 fill-pink-500" /></div>;
      case "star":
        return <div className={"w-7 h-7 text-yellow-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-spin" : "")}><Star className="w-3.5 h-3.5 fill-yellow-400" /></div>;
      case "plane":
        return <div className={"w-7 h-7 text-sky-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-bounce" : "")}><Plane className="w-3.5 h-3.5 -rotate-12" /></div>;
      case "ghost":
        return <div className={"w-7 h-7 text-violet-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-bounce" : "")}><Ghost className="w-3.5 h-3.5" /></div>;
      case "orbit":
        return <div className={"w-7 h-7 text-cyan-500 flex items-center justify-center drop-shadow " + (!isTrail ? "animate-spin" : "")}><Orbit className="w-3.5 h-3.5" /></div>;
      default:
        return <div className={"w-3 h-3 bg-indigo-600 rounded-full shadow-[0_0_6px_rgba(99,102,241,0.8)] " + (!isTrail ? "animate-pulse" : "")} />;
    }
  };

  const selectedBarStyleObj = barStyleOptions.find(o => o.id === loaderBarStyle) || barStyleOptions[0];

  return (
    <div className="space-y-6">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner
          title="YÜKLEYİCİ EKRANI AYARLARI"
          subtitle="Sayfa geçişlerindeki yükleme barının tasarımını, hızını, sesini ve simgesini kişiselleştirin."
          icon={<Zap className="w-6 h-6 text-indigo-500 animate-pulse" />}
        />
      </div>

      {/* Şirket Seçici (Yalnızca Süper Admin) */}
      {isSuperAdmin && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-100 dark:border-white/5 shadow-sm space-y-2 max-w-lg">
          <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
            Düzenlenecek Şirket
          </label>
          <select
            value={selectedTenantId}
            onChange={(e) => setSelectedTenantId(e.target.value)}
            className="w-full px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-slate-800 dark:text-slate-200 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-colors"
          >
            {tenants.map((t) => (
              <option key={t.id} value={t.id}>{t.name} ({t.slug})</option>
            ))}
          </select>
        </div>
      )}

      {/* Ana Grid Layout: Sol Panel (Tablar) ve Sağ Panel (Canlı Önizleme & Kaydet) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Sol Sütun (Tabbed Kontroller) - 2 Kolon Kaplar */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-white/5 shadow-sm overflow-hidden flex flex-col min-h-[480px]">
          
          {/* Tab Seçiciler (Premium Yatay Menü) */}
          <div className="flex border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02]">
            <button
              onClick={() => setActiveTab("style")}
              className={"flex-1 py-4 px-3 flex items-center justify-center gap-2 text-xs font-bold transition-all border-b-2 select-none " + (
                activeTab === "style"
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              )}
            >
              <Palette className="w-4 h-4" />
              <span>Bar Stili & Renkler</span>
            </button>
            
            <button
              onClick={() => setActiveTab("icon")}
              className={"flex-1 py-4 px-3 flex items-center justify-center gap-2 text-xs font-bold transition-all border-b-2 select-none " + (
                activeTab === "icon"
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              )}
            >
              <Sparkles className="w-4 h-4" />
              <span>Yükleme Simgesi</span>
            </button>
            
            <button
              onClick={() => setActiveTab("advanced")}
              className={"flex-1 py-4 px-3 flex items-center justify-center gap-2 text-xs font-bold transition-all border-b-2 select-none " + (
                activeTab === "advanced"
                  ? "border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-white dark:bg-slate-900"
                  : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              )}
            >
              <Sliders className="w-4 h-4" />
              <span>Hız, Ses & İz</span>
            </button>
          </div>

          {/* Tab İçerik Alanı */}
          <div className="p-6 flex-1">
            
            {/* TAB 1: BAR STİLİ & RENKLER */}
            {activeTab === "style" && (
              <div className="space-y-3.5">
                <div className="mb-4">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">İlerleme Çubuğu Tasarımı</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Lütfen sayfa yükleme çubuğu için istediğiniz renk geçişini seçin.</p>
                </div>
                
                <div className="space-y-2">
                  {barStyleOptions.map((opt) => (
                    <div
                      key={opt.id}
                      onClick={() => setLoaderBarStyle(opt.id)}
                      className={"flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer select-none group " + (
                        loaderBarStyle === opt.id
                          ? "border-indigo-600 bg-indigo-50/20 dark:bg-indigo-950/10 shadow-sm"
                          : "border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10"
                      )}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {/* Renk Önizleme */}
                        <div 
                          className={"w-10 h-3 rounded-full border border-slate-200/50 dark:border-white/10 shrink-0 " + opt.previewClass} 
                          style={opt.style}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h5 className="font-bold text-xs text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-tight">
                              {opt.name}
                            </h5>
                            {opt.badges.map((b, idx) => (
                              <span key={idx} className="px-1.5 py-0.5 bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-slate-500 rounded text-[8px] font-black uppercase tracking-wider">
                                {b}
                              </span>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-400 mt-0.5 leading-normal truncate">{opt.desc}</p>
                        </div>
                      </div>
                      <div className="shrink-0">
                        {loaderBarStyle === opt.id ? (
                          <CheckCircle2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-slate-200 dark:border-white/10" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

                        {/* TAB 2: YÜKLEME SİMGESİ */}
            {activeTab === "icon" && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">Simge ve Profil Resmi Ayarları</h4>
                  <p className="text-[10px] text-slate-400 mt-1">İlerleme çubuğunun ucunda hareket edecek simgeyi seçin.</p>
                </div>

                {/* Sınıflandırma (Tasnif) Sekmeleri */}
                <div className="flex flex-wrap gap-1 mb-2 bg-slate-50 dark:bg-white/[0.02] p-1 rounded-xl border border-slate-100 dark:border-white/5">
                  {["Tümü", ...categories].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedIconCategory(cat)}
                      className={"flex-1 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all " + (
                        selectedIconCategory === cat
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="space-y-4">
                  {/* Kompakt Simge Grid'i */}
                  <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                    {iconOptions
                      .filter((opt) => selectedIconCategory === "Tümü" || opt.category === selectedIconCategory)
                      .map((opt) => (
                        <div
                          key={opt.id}
                          onClick={() => setLoaderIcon(opt.id)}
                          title={opt.desc}
                          className={"flex flex-col items-center justify-center p-2 rounded-xl border transition-all cursor-pointer select-none group text-center relative " + (
                            loaderIcon === opt.id
                              ? "border-indigo-600 bg-indigo-50/20 dark:bg-indigo-950/10 shadow-sm"
                              : "border-slate-100 dark:border-white/5 hover:border-slate-200 dark:hover:border-white/10"
                          )}
                        >
                          <div className="w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-100 dark:border-white/5 group-hover:scale-105 transition-transform mb-1 shadow-sm overflow-hidden">
                            {opt.icon}
                          </div>
                          <span className="font-bold text-[8px] text-slate-700 dark:text-slate-300 truncate w-full leading-tight">
                            {opt.name}
                          </span>
                        </div>
                      ))}
                  </div>

                  {/* Profil Fotoğrafı Özel Ayarı */}
                  {(isSuperAdmin || isCompanyAdmin) && (
                    <div className="p-3 bg-violet-50/30 dark:bg-violet-950/5 rounded-2xl border border-violet-100/10 space-y-1.5 mt-2">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          id="allowProfilePhoto"
                          checked={allowProfilePhoto}
                          onChange={(e) => setAllowProfilePhoto(e.target.checked)}
                          className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
                        />
                        <label htmlFor="allowProfilePhoto" className="text-[11px] font-bold text-violet-800 dark:text-violet-400 cursor-pointer select-none">
                          Kullanıcı profil fotoğrafını yükleme barında göster
                        </label>
                      </div>
                      <p className="text-[9px] text-slate-400 ml-6 leading-relaxed">
                        Aktif edildiğinde, simge olarak &quot;Profil Fotoğrafı&quot; seçilirse personeller yükleme çubuğunun ucunda kendi avatarlarını görecektir.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: HIZ, SES & İZ */}
            {activeTab === "advanced" && (
              <div className="space-y-5">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">Efektler & Ekstra Özellikler</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Yükleyicinin hızı, tamamlanma sesi ve arkadan takip izini özelleştirin.</p>
                </div>

                <div className="space-y-4">
                  {/* İz Efekti */}
                  <div className="p-4 bg-slate-50/50 dark:bg-white/[0.02] rounded-2xl border border-slate-100 dark:border-white/5 flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="loaderBarTrail"
                      checked={loaderBarTrail}
                      onChange={(e) => setLoaderBarTrail(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <label htmlFor="loaderBarTrail" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none block">
                        İkon İz Bırakarak İlerlesin (Trail Effect)
                      </label>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                        Simgenin arkasından boyutu küçülerek takip eden 4 adet gölge simge gelerek hareket hissi kazandırır.
                      </p>
                    </div>
                  </div>

                  {/* Ses Ayarı */}
                  <div className="p-4 bg-slate-50/50 dark:bg-white/[0.02] rounded-2xl border border-slate-100 dark:border-white/5 flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="loaderSoundEnabled"
                      checked={loaderSoundEnabled}
                      onChange={(e) => setLoaderSoundEnabled(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer mt-0.5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-4">
                        <label htmlFor="loaderSoundEnabled" className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer select-none block">
                          Sayfa Geçişi Tamamlandığında Ses Çal
                        </label>
                        <button
                          type="button"
                          onClick={playPreviewChime}
                          className="flex items-center gap-1 px-2 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg text-[9px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-wider hover:bg-slate-50 transition-all shadow-sm"
                        >
                          <Volume2 className="w-3 h-3 text-indigo-500" /> Test Et
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                        Sayfa yüklenmesi başarıyla bittiğinde hafif, modern ve profesyonel bir başarı tınısı çalacaktır.
                      </p>
                    </div>
                  </div>

                  {/* Hız Ayarı */}
                  <div className="p-4 bg-slate-50/50 dark:bg-white/[0.02] rounded-2xl border border-slate-100 dark:border-white/5 space-y-2">
                    <div>
                      <h5 className="text-xs font-bold text-slate-700 dark:text-slate-300 select-none">Yükleme Simülasyon Hızı</h5>
                      <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">
                        Sayfa geçişleri sırasında çubuğun dolma hızını belirleyin.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {["slow", "normal", "fast"].map((s) => {
                        const label = s === "slow" ? "Yavaş (0.5x)" : s === "fast" ? "Hızlı (2.0x)" : "Normal (1.0x)";
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setLoaderSpeed(s)}
                            className={"flex-1 py-1.5 px-2.5 text-[9px] font-black uppercase tracking-wider rounded-xl border text-center transition-all select-none " + (
                              loaderSpeed === s
                                ? "bg-indigo-600 border-indigo-600 text-white shadow"
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:border-white/5 dark:text-slate-300 dark:hover:bg-slate-700"
                            )}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Sağ Sütun (Canlı Önizleme & Kaydetme) - 1 Kolon Kaplar */}
        <div className="space-y-6">
          
          {/* Canlı Önizleme Kartı */}
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 border border-slate-100 dark:border-white/5 shadow-sm space-y-4 relative overflow-hidden flex flex-col justify-between min-h-[220px]">
            <div className="absolute top-0 right-0 p-2 text-indigo-500/5 pointer-events-none">
              <Sparkles className="w-20 h-20 rotate-12" />
            </div>
            <div>
              <div className="flex items-center gap-2 border-b border-slate-50 dark:border-white/5 pb-3 mb-3">
                <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                  👁️
                </div>
                <h4 className="font-black text-xs text-slate-800 dark:text-white uppercase tracking-wider">Canlı Önizleme</h4>
              </div>
              <p className="text-[9px] text-slate-400 leading-relaxed mb-6">
                Seçtiğiniz simge, tasarım, hız, ses ve iz efektlerinin gerçek zamanlı simülasyonu:
              </p>

              {/* Önizleme Barı */}
              <div className="py-6 px-3 bg-slate-50/50 dark:bg-black/10 rounded-2xl border border-slate-100 dark:border-white/5 relative flex flex-col items-center justify-center">
                <div className="relative h-2.5 bg-slate-200/50 dark:bg-white/10 rounded-full w-full overflow-visible">
                  <div
                    className={"absolute left-0 top-0 bottom-0 rounded-full flex items-center " + selectedBarStyleObj.previewClass}
                    style={{ 
                      width: previewProgress + "%", 
                      ...selectedBarStyleObj.style,
                      transition: "width 50ms linear"
                    }}
                  >
                    {/* İz Kopyaları */}
                    {loaderBarTrail && [...Array(4)].map((_, i) => (
                      <div 
                        key={i} 
                        className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center"
                        style={{
                          marginRight: ((i + 1) * 14) + "px",
                          opacity: 0.6 - (i * 0.15),
                          transform: "translate(50%, -20%) scale(" + (1 - (i + 1) * 0.15) + ")",
                          zIndex: 10 - i,
                          pointerEvents: 'none'
                        }}
                      >
                        {renderPreviewIcon(true)}
                      </div>
                    ))}

                    {/* Ana İkon */}
                    <div className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center z-20">
                      {renderPreviewIcon(false)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <span className="text-[8px] text-slate-400 text-center leading-normal italic block">
              * Sayfa geçişlerinde üst bar bu şekilde görünecektir.
            </span>
          </div>

          {/* Kaydet Paneli */}
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-5 border border-slate-100 dark:border-white/5 shadow-sm space-y-4">
            {isSuperAdmin && (
              <div className="flex items-start gap-2.5 p-3 bg-amber-50/40 dark:bg-amber-950/10 rounded-2xl border border-amber-100/10">
                <input 
                  type="checkbox" 
                  id="applyAll" 
                  checked={applyAll} 
                  onChange={(e) => setApplyAll(e.target.checked)}
                  className="w-3.5 h-3.5 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer mt-0.5" 
                />
                <div>
                  <label htmlFor="applyAll" className="text-[10px] font-bold text-amber-800 dark:text-amber-400 cursor-pointer select-none block">
                    Tüm Şirketlere Uygula (Toplu)
                  </label>
                  <p className="text-[8px] text-amber-600 dark:text-amber-500/80 leading-normal mt-0.5">
                    Bu ayarlar tüm kayıtlı şirketlerin yükleyicilerine uygulanacaktır.
                  </p>
                </div>
              </div>
            )}

            <button 
              onClick={handleSave} 
              disabled={loading}
              className="w-full py-3.5 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 hover:shadow-md hover:shadow-indigo-500/15 disabled:bg-indigo-400 transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> KAYDEDİLİYOR...
                </>
              ) : (
                "AYARLARI KAYDET"
              )}
            </button>
          </div>

        </div>

      </div>

      <style jsx global>{`
        @keyframes progressStripes {
          from { background-position: 0 0; }
          to { background-position: 40px 0; }
        }
        @keyframes rainbowMove {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-bar-stripes {
          background-size: 40px 40px;
          animation: progressStripes 1s linear infinite !important;
        }
        .animate-bar-rainbow {
          background-size: 200% auto;
          animation: rainbowMove 3s ease infinite !important;
        }
      `}</style>
    </div>
  );
}
