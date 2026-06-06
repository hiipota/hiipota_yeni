"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { signOut } from "next-auth/react";
import { useSession } from "next-auth/react";
import { Clock, LogOut } from "lucide-react";
import { clsx } from "clsx";

const FALLBACK_IDLE_MINUTES = 15;
const WARNING_THRESHOLD = 60; // Son 60 saniyede turuncu uyarı
const CRITICAL_THRESHOLD = 30; // Son 30 saniyede kırmızı kritik
const POLL_INTERVAL_MS = 5 * 60 * 1000; // Her 5 dakikada bir API'yi kontrol et

export default function IdleTimer() {
  const { data: session } = useSession();

  // Session'dan başlangıç değerini al
  const sessionMinutes = (session?.user as any)?.idleTimeoutMinutes ?? FALLBACK_IDLE_MINUTES;

  // Gerçek aktif süre (API'den güncel değer alınabilir)
  const [idleMinutes, setIdleMinutes] = useState<number>(sessionMinutes);
  const [timeLeft, setTimeLeft] = useState<number>(sessionMinutes * 60);

  // Ref'ler: event listener ve interval içinden güncel değerlere erişmek için
  const idleTimeRef = useRef<number>(sessionMinutes * 60);
  const timeLeftRef = useRef<number>(sessionMinutes * 60);

  // Session'dan gelen başlangıç değerini uygula
  useEffect(() => {
    const secs = sessionMinutes * 60;
    setIdleMinutes(sessionMinutes);
    setTimeLeft(secs);
    idleTimeRef.current = secs;
    timeLeftRef.current = secs;
  }, [sessionMinutes]);

  // ✅ Periyodik API kontrolü: admin süreyi değiştirirse aktif session güncellenir
  useEffect(() => {
    const fetchCurrentTimeout = async () => {
      try {
        const res = await fetch("/api/admin/idle-timeout", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const newMinutes: number = data.idleTimeoutMinutes ?? data.tenant?.idleTimeoutMinutes ?? FALLBACK_IDLE_MINUTES;

        if (newMinutes !== idleMinutes) {
          const newSecs = newMinutes * 60;
          setIdleMinutes(newMinutes);
          // Kalan süreyi de güncelle (mevcut süre > yeni max ise kırp)
          setTimeLeft((prev) => Math.min(prev, newSecs));
          idleTimeRef.current = newSecs;
        }
      } catch (_) {
        // Sessizce başarısız ol, mevcut değerle devam et
      }
    };

    // İlk mount'ta da çek (session güncel olmayabilir)
    fetchCurrentTimeout();

    const pollInterval = setInterval(fetchCurrentTimeout, POLL_INTERVAL_MS);
    return () => clearInterval(pollInterval);
  }, [idleMinutes]);

  const timeDisplayRef = useRef<HTMLSpanElement>(null);

  // Update DOM directly for the timer text to avoid React re-renders
  const updateDisplay = useCallback((secs: number) => {
    if (timeDisplayRef.current) {
      const safeSecs = isNaN(secs) ? 0 : secs;
      const m = Math.floor(safeSecs / 60);
      const s = safeSecs % 60;
      timeDisplayRef.current.innerText = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
  }, []);

  useEffect(() => {
    const events = ["mousemove", "keydown", "scroll", "touchstart", "mousedown"];
    const handleActivity = () => {
      timeLeftRef.current = idleTimeRef.current;
      updateDisplay(timeLeftRef.current);
    };

    events.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));

    const interval = setInterval(() => {
      timeLeftRef.current -= 1;
      const currentSecs = timeLeftRef.current;

      if (currentSecs <= 0) {
        clearInterval(interval);
        // Log auto logout
        fetch("/api/user/logout-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "AUTO" }),
        }).finally(() => {
          localStorage.removeItem("user-profile-override");
          localStorage.removeItem("active_route_alarm");
          signOut({ callbackUrl: "/" });
        });
        return;
      }

      // Update the text directly without triggering a React re-render
      updateDisplay(currentSecs);

      // Only trigger a re-render if we cross into warning/critical thresholds
      // to update the component's styles (colors/animations)
      if (currentSecs === WARNING_THRESHOLD || currentSecs === CRITICAL_THRESHOLD || currentSecs === WARNING_THRESHOLD + 1 || currentSecs === CRITICAL_THRESHOLD + 1) {
        setTimeLeft(currentSecs);
      }
    }, 1000);

    return () => {
      events.forEach((e) => window.removeEventListener(e, handleActivity));
      clearInterval(interval);
    };
  }, [updateDisplay]);

  const isWarning = timeLeftRef.current <= WARNING_THRESHOLD;
  const isCritical = timeLeftRef.current <= CRITICAL_THRESHOLD;

  return (
    <div
      title={`${idleMinutes} dk hareketsizlik sonrası otomatik çıkış.`}
      className={clsx(
        "h-8 sm:h-10 px-2 sm:px-3 flex items-center justify-center gap-1.5 sm:gap-2 rounded-lg sm:rounded-xl border transition-all duration-500 cursor-default select-none shrink-0",
        isCritical
          ? "border-red-400 text-red-700 bg-red-50 animate-pulse shadow-red-100 shadow-md"
          : isWarning
          ? "border-orange-300 text-orange-600 bg-orange-50 animate-pulse"
          : "border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 bg-transparent hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out"
      )}
    >
      {isCritical ? (
        <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-red-600" />
      ) : (
        <Clock className={clsx("w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0", isWarning ? "text-orange-500" : "text-slate-400")} />
      )}
      <span ref={timeDisplayRef} className="text-xs sm:text-sm font-mono font-semibold w-[42px]">
        {String(Math.floor((timeLeftRef.current || 0) / 60)).padStart(2, "0")}:{String((timeLeftRef.current || 0) % 60).padStart(2, "0")}
      </span>
    </div>
  );
}


