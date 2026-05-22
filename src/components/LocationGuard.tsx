"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ShieldAlert, RefreshCw } from "lucide-react";

export default function LocationGuard({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const [status, setStatus] = useState<"checking" | "granted" | "denied" | "error">("checking");
  const [shouldShow, setShouldShow] = useState(false);

  const checkLocation = () => {
    setStatus("checking");
    if (!("geolocation" in navigator)) {
      setStatus("error");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      () => {
        setStatus("granted");
      },
      (error) => {
        // Only log detailed error if it's not a simple permission denial
        if (error.code !== 1) {
          console.warn("Location check failed:", error.message, `(Code: ${error.code})`);
        }
        setStatus("denied");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  useEffect(() => {
    // Skip for Super Admin
    if (session?.user?.role === "SUPER_ADMIN") {
      setStatus("granted");
      return;
    }

    // Check frequency
    const lastPrompt = localStorage.getItem("last_location_prompt");
    const today = new Date().toDateString();
    
    if (lastPrompt !== today) {
      checkLocation();
      setShouldShow(true);
      localStorage.setItem("last_location_prompt", today);
    } else {
      setStatus("granted");
    }
  }, [session]);

  const logStatus = async (status: string) => {
    if (session?.user?.role === "SUPER_ADMIN") return;
    try {
      await fetch("/api/user/location-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
    } catch (e) {}
  };

  useEffect(() => {
    if (status !== "checking") {
      logStatus(status);
    }
  }, [status]);

  return (
    <>
      {shouldShow && status === "denied" && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[50] w-full max-w-xl animate-in slide-in-from-top-8 duration-700 px-4">
          <div className="bg-slate-900/90 backdrop-blur-xl border border-white/10 p-6 rounded-[2.5rem] shadow-2xl flex items-center justify-between gap-6 relative">
            <button 
              onClick={() => setShouldShow(false)}
              className="absolute -top-3 -right-3 w-8 h-8 bg-white text-slate-900 rounded-full flex items-center justify-center shadow-xl border border-slate-100 hover:bg-red-500 hover:text-white transition-all"
            >
              <RefreshCw className="w-4 h-4 rotate-45" />
            </button>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-500/20 rounded-2xl flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <p className="text-white font-black text-sm tracking-tight">Konum İzni Öneriliyor</p>
                <p className="text-slate-400 text-xs font-medium">Masraf ve saha operasyonları için konum izni vermeniz önerilir.</p>
              </div>
            </div>
            <button 
              onClick={() => {
                checkLocation();
                setShouldShow(false);
              }}
              className="px-6 py-3 bg-white text-slate-900 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-500 hover:text-white transition-all whitespace-nowrap"
            >
              ŞİMDİ ETKİNLEŞTİR
            </button>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
