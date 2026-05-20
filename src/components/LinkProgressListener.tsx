"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Trophy, Car, RefreshCw, Rocket, Flame, Heart, Star, Plane, Ghost, Orbit } from "lucide-react";
import Image from "next/image";

export default function LinkProgressListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);
  const [loaderIcon, setLoaderIcon] = useState<string>("default");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [allowProfilePhoto, setAllowProfilePhoto] = useState<boolean>(false);

  useEffect(() => {
    const fetchLoaderSettings = async () => {
      try {
        const resSettings = await fetch("/api/admin/tenant-settings");
        if (resSettings.ok) {
          const settings = await resSettings.json();
          if (settings.loaderIcon) setLoaderIcon(settings.loaderIcon);
          if (settings.loaderAllowProfilePhoto !== undefined) setAllowProfilePhoto(settings.loaderAllowProfilePhoto);
        }

        const tenantId = (session?.user as any)?.tenantId;
        if (tenantId) {
          const resTenant = await fetch(`/api/admin/tenants?id=${tenantId}`);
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
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        const diff = prev < 50 ? 8 : prev < 75 ? 4 : 1;
        return prev + diff;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [active]);

  if (!visible) return null;

  const renderLoaderIcon = () => {
    // Profile photo mode
    if (loaderIcon === "profilePhoto" && allowProfilePhoto && profilePhotoUrl) {
      return (
        <div className="w-7 h-7 rounded-full overflow-hidden bg-white border-2 border-white shadow-lg animate-pulse">
          <Image src={profilePhotoUrl} alt="Profil" width={28} height={28} className="w-full h-full object-cover" />
        </div>
      );
    }

    switch (loaderIcon) {
      case "ball":
        return <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center shadow-lg animate-spin text-white"><Trophy className="w-3.5 h-3.5" /></div>;
      case "car":
        return <div className="w-8 h-8 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce"><Car className="w-5 h-5" /></div>;
      case "logo":
        if (logoUrl) {
          return <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-md animate-pulse"><Image src={logoUrl} alt="Logo" width={24} height={24} className="w-full h-full object-contain p-0.5" /></div>;
        }
        return <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg animate-pulse text-white"><RefreshCw className="w-3.5 h-3.5 animate-spin" /></div>;
      case "profilePhoto":
        // Fallback when no photo or not allowed
        return <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg animate-pulse text-white"><RefreshCw className="w-3.5 h-3.5 animate-spin" /></div>;
      case "rocket":
        return <div className="w-7 h-7 text-orange-500 flex items-center justify-center drop-shadow-md animate-bounce"><Rocket className="w-4 h-4 rotate-45" /></div>;
      case "flame":
        return <div className="w-7 h-7 bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow-lg text-white animate-pulse"><Flame className="w-3.5 h-3.5" /></div>;
      case "heart":
        return <div className="w-7 h-7 text-pink-500 flex items-center justify-center drop-shadow-md animate-ping"><Heart className="w-4 h-4 fill-pink-500" /></div>;
      case "star":
        return <div className="w-7 h-7 text-yellow-500 flex items-center justify-center drop-shadow-md animate-spin"><Star className="w-4 h-4 fill-yellow-400" /></div>;
      case "plane":
        return <div className="w-7 h-7 text-sky-500 flex items-center justify-center drop-shadow-md animate-bounce"><Plane className="w-4 h-4 -rotate-12" /></div>;
      case "ghost":
        return <div className="w-7 h-7 text-violet-500 flex items-center justify-center drop-shadow-md animate-bounce"><Ghost className="w-4 h-4" /></div>;
      case "orbit":
        return <div className="w-7 h-7 text-cyan-500 flex items-center justify-center drop-shadow-md animate-spin"><Orbit className="w-4 h-4" /></div>;
      default:
        return <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)] animate-pulse" />;
    }
  };

  return (
    <div
      className="fixed top-0 left-0 right-0 h-1.5 bg-indigo-100 dark:bg-white/10 z-[99999] pointer-events-none transition-opacity duration-300"
      style={{ opacity: active ? 1 : 0 }}
    >
      <div
        className="h-full bg-indigo-600 transition-all duration-300 ease-out relative"
        style={{ width: `${progress}%` }}
      >
        <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 flex items-center justify-center transition-all duration-300">
          {renderLoaderIcon()}
        </div>
      </div>
    </div>
  );
}
