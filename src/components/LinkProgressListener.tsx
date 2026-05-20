"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { Trophy, Car, RefreshCw } from "lucide-react";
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

  // Fetch settings on mount and when session/tenant changes
  useEffect(() => {
    const fetchLoaderSettings = async () => {
      try {
        const resSettings = await fetch("/api/admin/tenant-settings");
        if (resSettings.ok) {
          const settings = await resSettings.json();
          if (settings.loaderIcon) {
            setLoaderIcon(settings.loaderIcon);
          }
        }
        
        // Fetch tenant logo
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
      } catch (e) {
        console.error("Error loading progress loader settings:", e);
      }
    };

    if (session) {
      fetchLoaderSettings();
    }

    // Listen for custom settings changes to update instantly
    const handleSettingsUpdate = () => {
      fetchLoaderSettings();
    };
    window.addEventListener("loaderSettingsUpdated", handleSettingsUpdate);
    return () => window.removeEventListener("loaderSettingsUpdated", handleSettingsUpdate);
  }, [session]);

  // Complete progress when pathname/searchParams change
  useEffect(() => {
    if (active) {
      setProgress(100);
      const timer = setTimeout(() => {
        setActive(false);
        setVisible(false);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [pathname, searchParams]);

  // Listen for link clicks
  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      let target = e.target as HTMLElement | null;

      // Walk up to find anchor tag
      while (target && target.tagName !== "A") {
        target = target.parentElement;
      }

      if (!target || target.tagName !== "A") return;

      const anchor = target as HTMLAnchorElement;
      const href = anchor.getAttribute("href");

      // Check if it's a valid internal, non-target-blank link
      if (
        href && 
        href.startsWith("/") && 
        !href.startsWith("/#") &&
        anchor.getAttribute("target") !== "_blank" &&
        !e.defaultPrevented &&
        e.button === 0 && // Left click only
        !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) // No modifier keys
      ) {
        // Start progress loader
        setProgress(0);
        setActive(true);
        setVisible(true);
      }
    };

    document.addEventListener("click", handleLinkClick, { capture: true });
    return () => document.removeEventListener("click", handleLinkClick, { capture: true });
  }, []);

  // Incremental animation logic
  useEffect(() => {
    if (!active) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        // Start fast, then slow down
        const diff = prev < 50 ? 8 : prev < 75 ? 4 : 1;
        return prev + diff;
      });
    }, 100);

    return () => clearInterval(interval);
  }, [active]);

  if (!visible) return null;

  const renderLoaderIcon = () => {
    switch (loaderIcon) {
      case "ball":
        return (
          <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center shadow-lg animate-spin text-white">
            <Trophy className="w-3.5 h-3.5" />
          </div>
        );
      case "car":
        return (
          <div className="w-8 h-8 text-rose-500 flex items-center justify-center drop-shadow-md animate-bounce">
            <Car className="w-5 h-5" />
          </div>
        );
      case "logo":
        if (logoUrl) {
          return (
            <div className="w-7 h-7 rounded-lg overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow-md animate-pulse">
              <Image src={logoUrl} alt="Logo" width={24} height={24} className="w-full h-full object-contain p-0.5" />
            </div>
          );
        }
        // Fallback to default spinner if no logo
        return (
          <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center shadow-lg animate-pulse text-white">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          </div>
        );
      default:
        return (
          <div className="w-3.5 h-3.5 bg-indigo-600 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)] animate-pulse" />
        );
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
        {/* Icon flowing at the front edge of the progress bar */}
        <div 
          className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 flex items-center justify-center transition-all duration-300"
        >
          {renderLoaderIcon()}
        </div>
      </div>
    </div>
  );
}
