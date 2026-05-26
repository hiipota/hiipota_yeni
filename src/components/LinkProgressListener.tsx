"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Trophy, Car, RefreshCw, Rocket, Flame, Heart, Star, Plane, Ghost, Orbit,
  Cat, Dog, Turtle, Rabbit
} from "lucide-react";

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

const barStyles: Record<string, { style: React.CSSProperties; className?: string }> = {
  tr: {
    style: {
      backgroundImage: "repeating-linear-gradient(45deg, #dc2626 0px, #dc2626 10px, #ffffff 10px, #ffffff 20px)",
      backgroundSize: "40px 40px",
    },
    className: "animate-bar-stripes",
  },
  default: {
    style: {
      backgroundColor: "#4f46e5",
    },
    className: "",
  },
  gs: {
    style: {
      backgroundImage: "repeating-linear-gradient(45deg, #f59e0b 0px, #f59e0b 10px, #dc2626 10px, #dc2626 20px)",
      backgroundSize: "40px 40px",
    },
    className: "animate-bar-stripes",
  },
  fb: {
    style: {
      backgroundImage: "repeating-linear-gradient(45deg, #eab308 0px, #eab308 10px, #1e3a8a 10px, #1e3a8a 20px)",
      backgroundSize: "40px 40px",
    },
    className: "animate-bar-stripes",
  },
  bjk: {
    style: {
      backgroundImage: "repeating-linear-gradient(45deg, #000000 0px, #000000 10px, #ffffff 10px, #ffffff 20px)",
      backgroundSize: "40px 40px",
    },
    className: "animate-bar-stripes",
  },
  rainbow: {
    style: {
      backgroundImage: "linear-gradient(to right, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7)",
      backgroundSize: "200% auto",
    },
    className: "animate-bar-rainbow",
  },
  neon: {
    style: {
      backgroundImage: "linear-gradient(to right, #06b6d4, #3b82f6, #d946ef)",
      boxShadow: "0 0 12px rgba(6, 182, 212, 0.8), 0 0 4px rgba(217, 70, 239, 0.4)",
    },
    className: "",
  },
};

export default function LinkProgressListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  
  // Customization States
  const [loaderIcon, setLoaderIcon] = useState<string>("logo");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [allowProfilePhoto, setAllowProfilePhoto] = useState<boolean>(false);
  const [loaderBarStyle, setLoaderBarStyle] = useState<string>("tr");
  const [loaderBarTrail, setLoaderBarTrail] = useState<boolean>(false);
  const [loaderSoundEnabled, setLoaderSoundEnabled] = useState<boolean>(false);
  const [loaderSpeed, setLoaderSpeed] = useState<string>("normal");

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  useEffect(() => {
    const fetchLoaderSettings = async () => {
      try {
        const resSettings = await fetch("/api/admin/tenant-settings?t=" + Date.now(), { cache: "no-store" });
        if (resSettings.ok) {
          const settings = await resSettings.json();
          if (settings.loaderIcon) setLoaderIcon(settings.loaderIcon);
          if (settings.loaderAllowProfilePhoto !== undefined) setAllowProfilePhoto(settings.loaderAllowProfilePhoto);
          if (settings.loaderBarStyle) setLoaderBarStyle(settings.loaderBarStyle);
          if (settings.loaderBarTrail !== undefined) setLoaderBarTrail(settings.loaderBarTrail);
          if (settings.loaderSoundEnabled !== undefined) setLoaderSoundEnabled(settings.loaderSoundEnabled);
          if (settings.loaderSpeed) setLoaderSpeed(settings.loaderSpeed);
        }

        const tenantId = (session?.user as any)?.tenantId;
        if (tenantId) {
          const resTenant = await fetch(`/api/admin/tenants?id=${tenantId}&t=${Date.now()}`, { cache: "no-store" });
          if (resTenant.ok) {
            const tenantData = await resTenant.json();
            if (tenantData.tenants && tenantData.tenants.length > 0) {
              setLogoUrl(tenantData.tenants[0].logoUrl || null);
            }
          }
        }

        // Fetch profile photo
        const savedOverride = typeof window !== "undefined" ? localStorage.getItem("user-profile-override") : null;
        if (savedOverride) {
          try {
            const override = JSON.parse(savedOverride);
            if (override.photoUrl) setProfilePhotoUrl(override.photoUrl);
          } catch {}
        }
      } catch (e) {
        console.error("Loader settings error:", e);
      }
    };

    if (session) fetchLoaderSettings();

    const handleSettingsUpdate = () => { fetchLoaderSettings(); };
    window.addEventListener("loaderSettingsUpdated", handleSettingsUpdate);
    return () => window.removeEventListener("loaderSettingsUpdated", handleSettingsUpdate);
  }, [session]);

  useEffect(() => {
    if (active) {
      setProgress(100);
      if (loaderSoundEnabled) {
        playChime();
      }
      const timer = setTimeout(() => { setActive(false); setVisible(false); }, 400);
      return () => clearTimeout(timer);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      let target = e.target as HTMLElement | null;
      while (target && target.tagName !== "A") { target = target.parentElement; }
      if (!target || target.tagName !== "A") return;
      const anchor = target as HTMLAnchorElement;
      const href = anchor.getAttribute("href");
      if (href && href.startsWith("/") && !href.startsWith("/#") && anchor.getAttribute("target") !== "_blank" && !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) {
        setProgress(0); setActive(true); setVisible(true);
      }
    };
    document.addEventListener("click", handleLinkClick, { capture: true });
    return () => document.removeEventListener("click", handleLinkClick, { capture: true });
  }, []);

  useEffect(() => {
    if (!active) return;
    const intervalTime = loaderSpeed === "slow" ? 200 : loaderSpeed === "fast" ? 50 : 100;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const diff = prev < 50 ? 8 : prev < 75 ? 4 : 1;
        return prev + diff;
      });
    }, intervalTime);
    return () => clearInterval(interval);
  }, [active, loaderSpeed]);

  if (!visible) return null;

  const playChime = () => {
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

  const renderLoaderIcon = (isTrail = false) => {
    // Profile photo mode
    if (loaderIcon === "profilePhoto" && allowProfilePhoto && profilePhotoUrl) {
      return (
        <div className={`w-7 h-7 rounded-full overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow ${!isTrail ? "animate-pulse" : ""}`}>
          <img src={profilePhotoUrl} alt="Profil" className="w-full h-full object-cover" />
        </div>
      );
    }

    switch (loaderIcon) {
      case "flag_tr":
        return <TurkishFlagIcon className={isTrail ? "w-4.5 h-4.5" : "w-5.5 h-5.5"} />;
      case "cat":
        return <div className={`w-7 h-7 text-amber-600 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Cat className="w-4.5 h-4.5" /></div>;
      case "dog":
        return <div className={`w-7 h-7 text-indigo-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-pulse" : ""}`}><Dog className="w-4.5 h-4.5" /></div>;
      case "turtle":
        return <div className={`w-7 h-7 text-emerald-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Turtle className="w-4.5 h-4.5" /></div>;
      case "rabbit":
        return <div className={`w-7 h-7 text-pink-400 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Rabbit className="w-4.5 h-4.5" /></div>;
      case "ball":
        return <div className={`w-7 h-7 bg-amber-500 rounded-full flex items-center justify-center shadow text-white ${!isTrail ? "animate-spin" : ""}`}><Trophy className="w-3.5 h-3.5" /></div>;
      case "car":
        return <div className={`w-7 h-7 text-rose-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Car className="w-4.5 h-4.5" /></div>;
      case "logo":
        if (isSuperAdmin) {
          return <TurkishFlagIcon className={isTrail ? "w-4.5 h-4.5" : "w-5.5 h-5.5"} />;
        }
        if (logoUrl) {
          return (
            <div className={`w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow ${!isTrail ? "animate-pulse" : ""}`}>
              <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-0.5" />
            </div>
          );
        }
        return (
          <div className="w-7 h-7 bg-indigo-600 rounded-full flex items-center justify-center shadow text-white animate-pulse">
            <RefreshCw className="w-4 h-4 animate-spin" />
          </div>
        );
      case "profilePhoto":
        // Fallback when no photo or not allowed
        return (
          <div className="w-7 h-7 bg-indigo-600 rounded-full flex items-center justify-center shadow text-white animate-pulse">
            <RefreshCw className="w-4 h-4 animate-spin" />
          </div>
        );
      case "rocket":
        return <div className={`w-7 h-7 text-orange-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Rocket className="w-4 h-4 rotate-45" /></div>;
      case "flame":
        return <div className={`w-7 h-7 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow text-white ${!isTrail ? "animate-pulse" : ""}`}><Flame className="w-3.5 h-3.5" /></div>;
      case "heart":
        return <div className={`w-7 h-7 text-pink-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-ping" : ""}`}><Heart className="w-4.5 h-4.5 fill-pink-500" /></div>;
      case "star":
        return <div className={`w-7 h-7 text-yellow-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-spin" : ""}`}><Star className="w-4.5 h-4.5 fill-yellow-400" /></div>;
      case "plane":
        return <div className={`w-7 h-7 text-sky-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Plane className="w-4.5 h-4.5 -rotate-12" /></div>;
      case "ghost":
        return <div className={`w-7 h-7 text-violet-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-bounce" : ""}`}><Ghost className="w-4.5 h-4.5" /></div>;
      case "orbit":
        return <div className={`w-7 h-7 text-cyan-500 flex items-center justify-center drop-shadow ${!isTrail ? "animate-spin" : ""}`}><Orbit className="w-4.5 h-4.5" /></div>;
      default:
        return <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />;
    }
  };

  const selectedBarStyleObj = barStyles[loaderBarStyle] || barStyles.default;

  return (
    <div
      className="fixed top-0 left-0 right-0 h-2.5 bg-indigo-100 dark:bg-white/10 z-[99999] pointer-events-none transition-opacity duration-300"
      style={{ opacity: active ? 1 : 0 }}
    >
      <div
        className={`h-full transition-all duration-300 ease-out relative ${selectedBarStyleObj.className}`}
        style={{ width: `${progress}%`, ...selectedBarStyleObj.style }}
      >
        {/* Iz Kopyalari */}
        {loaderBarTrail && [...Array(4)].map((_, i) => (
          <div 
            key={i} 
            className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center"
            style={{
              marginRight: `${(i + 1) * 14}px`,
              opacity: 0.6 - (i * 0.15),
              transform: `translate(50%, -20%) scale(${1 - (i + 1) * 0.15})`,
              zIndex: 10 - i,
              pointerEvents: 'none'
            }}
          >
            {renderLoaderIcon(true)}
          </div>
        ))}

        {/* Ana İkon */}
        <div className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center z-20">
          {renderLoaderIcon(false)}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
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
      `}} />
    </div>
  );
}
