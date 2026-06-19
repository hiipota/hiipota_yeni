"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  barStylesMap,
  getLoaderIcon,
  playLoaderChime,
  loaderKeyframes,
  loaderSpeedToTickMs,
} from "@/utils/loaderConstants";
import { resolveLoaderTenantId } from "@/lib/loader-settings";

export default function LinkProgressListener() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [progress, setProgress] = useState(0);
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(false);

  const [loaderIcon, setLoaderIcon] = useState("logo");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string | null>(null);
  const [allowProfilePhoto, setAllowProfilePhoto] = useState(false);
  const [loaderBarStyle, setLoaderBarStyle] = useState("tr");
  const [loaderBarTrail, setLoaderBarTrail] = useState(false);
  const [loaderSoundEnabled, setLoaderSoundEnabled] = useState(false);
  const [loaderSoundType, setLoaderSoundType] = useState("chime");
  const [loaderSoundVolume, setLoaderSoundVolume] = useState(50);
  const [loaderSpeed, setLoaderSpeed] = useState("50");
  const [loaderPerformanceMode, setLoaderPerformanceMode] = useState(false);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  const fetchLoaderSettings = useCallback(async () => {
    if (!session) return;
    try {
      const resSettings = await fetch("/api/admin/tenant-settings?t=" + Date.now(), {
        cache: "no-store",
      });
      if (resSettings.ok) {
        const settings = await resSettings.json();
        if (settings.loaderIcon) setLoaderIcon(settings.loaderIcon);
        if (settings.loaderAllowProfilePhoto !== undefined) {
          setAllowProfilePhoto(settings.loaderAllowProfilePhoto);
        }
        if (settings.loaderBarStyle) setLoaderBarStyle(settings.loaderBarStyle);
        if (settings.loaderBarTrail !== undefined) setLoaderBarTrail(settings.loaderBarTrail);
        if (settings.loaderSoundEnabled !== undefined) {
          setLoaderSoundEnabled(settings.loaderSoundEnabled);
        }
        if (settings.loaderSoundType) setLoaderSoundType(settings.loaderSoundType);
        if (settings.loaderSoundVolume !== undefined) {
          setLoaderSoundVolume(settings.loaderSoundVolume);
        }
        if (settings.loaderSpeed !== undefined) setLoaderSpeed(String(settings.loaderSpeed));
        if (settings.loaderPerformanceMode !== undefined) {
          setLoaderPerformanceMode(settings.loaderPerformanceMode);
        }
      }

      const tenantId = resolveLoaderTenantId(session.user?.role, session.user?.tenantId);
      if (tenantId) {
        const resTenant = await fetch(`/api/admin/tenants?id=${tenantId}&t=${Date.now()}`, {
          cache: "no-store",
        });
        if (resTenant.ok) {
          const tenantData = await resTenant.json();
          if (tenantData.tenants?.[0]?.logoUrl) {
            setLogoUrl(tenantData.tenants[0].logoUrl);
          }
        }
      }

      const image = session.user?.image;
      if (image) {
        setProfilePhotoUrl(image);
      } else if (typeof window !== "undefined") {
        const savedOverride = localStorage.getItem("user-profile-override");
        if (savedOverride) {
          try {
            const override = JSON.parse(savedOverride);
            if (override.photoUrl) setProfilePhotoUrl(override.photoUrl);
          } catch {
            /* ignore */
          }
        }
      }
    } catch (e) {
      console.error("Loader settings error:", e);
    }
  }, [session]);

  useEffect(() => {
    fetchLoaderSettings();
    const handleSettingsUpdate = () => {
      fetchLoaderSettings();
    };
    window.addEventListener("loaderSettingsUpdated", handleSettingsUpdate);
    return () => window.removeEventListener("loaderSettingsUpdated", handleSettingsUpdate);
  }, [fetchLoaderSettings]);

  useEffect(() => {
    if (!active) return;
    setProgress(100);
    if (loaderSoundEnabled) {
      playLoaderChime(loaderSoundType, loaderSoundVolume);
    }
    const timer = setTimeout(() => {
      setActive(false);
      setVisible(false);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- complete only on route change
  }, [pathname, searchParams]);

  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      let target = e.target as HTMLElement | null;
      while (target && target.tagName !== "A") {
        target = target.parentElement;
      }
      if (!target || target.tagName !== "A") return;
      const anchor = target as HTMLAnchorElement;
      const href = anchor.getAttribute("href");
      if (
        href &&
        href.startsWith("/") &&
        !href.startsWith("/#") &&
        anchor.getAttribute("target") !== "_blank" &&
        !e.defaultPrevented &&
        e.button === 0 &&
        !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      ) {
        setProgress(0);
        setActive(true);
        setVisible(true);
      }
    };
    document.addEventListener("click", handleLinkClick, { capture: true });
    return () => document.removeEventListener("click", handleLinkClick, { capture: true });
  }, []);

  useEffect(() => {
    if (!active) return;
    const intervalTime = loaderSpeedToTickMs(loaderSpeed);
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

  const effectiveIcon =
    loaderIcon === "profilePhoto" && allowProfilePhoto ? "profilePhoto" : loaderIcon;

  const iconOpts = {
    isSuperAdmin,
    logoUrl,
    profilePhotoUrl: allowProfilePhoto ? profilePhotoUrl : null,
    performanceMode: loaderPerformanceMode,
  };

  const selectedBarStyleObj = barStylesMap[loaderBarStyle] || barStylesMap.default;

  return (
    <div
      className="fixed top-0 left-0 right-0 h-2.5 bg-indigo-100 dark:bg-white/10 z-[99999] pointer-events-none transition-opacity duration-300"
      style={{ opacity: active ? 1 : 0 }}
    >
      <div
        className={`h-full transition-all duration-300 ease-out relative ${selectedBarStyleObj.className || ""}`}
        style={{ width: `${progress}%`, ...selectedBarStyleObj.style }}
      >
        {loaderBarTrail &&
          [...Array(4)].map((_, i) => (
            <div
              key={i}
              className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center"
              style={{
                marginRight: `${(i + 1) * 14}px`,
                opacity: 0.6 - i * 0.15,
                transform: `translate(50%, -20%) scale(${1 - (i + 1) * 0.15})`,
                zIndex: 10 - i,
                pointerEvents: "none",
              }}
            >
              {getLoaderIcon(effectiveIcon, { ...iconOpts, isTrail: true })}
            </div>
          ))}

        <div className="absolute right-0 top-1/2 -translate-y-[20%] translate-x-1/2 flex items-center justify-center z-20">
          {getLoaderIcon(effectiveIcon, { ...iconOpts, isTrail: false })}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: loaderKeyframes }} />
    </div>
  );
}
