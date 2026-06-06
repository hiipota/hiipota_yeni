"use client";

import React, { useEffect, useState, useRef } from "react";
import { X, Sparkles } from "lucide-react";
import { useSession } from "next-auth/react";
import Image from "next/image";

export default function MascotGaze() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const mascotRef = useRef<HTMLDivElement>(null);
  const [leftPupilPos, setLeftPupilPos] = useState({ x: 0, y: 0 });
  const [rightPupilPos, setRightPupilPos] = useState({ x: 0, y: 0 });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [userName, setUserName] = useState<string>("");

  // Fetch user profile photo
  useEffect(() => {
    if (!session?.user) return;

    // Try localStorage first
    const savedOverride = typeof window !== "undefined" ? localStorage.getItem("user-profile-override") : null;
    if (savedOverride) {
      try {
        const overrideData = JSON.parse(savedOverride);
        if (overrideData.photoUrl) setPhotoUrl(overrideData.photoUrl);
        if (overrideData.name) setUserName(overrideData.name);
      } catch {}
    }

    // Also listen for profile updates
    const handleProfileUpdate = (e: any) => {
      if (e.detail?.photoUrl) setPhotoUrl(e.detail.photoUrl);
      if (e.detail?.name) setUserName(e.detail.name);
    };
    window.addEventListener("profileUpdated", handleProfileUpdate);

    // Fallback: fetch from API
    fetch("/api/user/me")
      .then(r => r.json())
      .then(data => {
        if (data?.photoUrl) setPhotoUrl(data.photoUrl);
        if (data?.firstName || data?.lastName) {
          setUserName(`${data.firstName || ""} ${data.lastName || ""}`.trim());
        }
      })
      .catch(() => {});

    return () => window.removeEventListener("profileUpdated", handleProfileUpdate);
  }, [session]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!mascotRef.current) return;

      const mascotRect = mascotRef.current.getBoundingClientRect();
      const centerX = mascotRect.left + mascotRect.width / 2;
      const centerY = mascotRect.top + mascotRect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 2.5;

      const offsetX = (dx / dist) * maxOffset;
      const offsetY = (dy / dist) * maxOffset;

      setLeftPupilPos({ x: offsetX, y: offsetY });
      setRightPupilPos({ x: offsetX, y: offsetY });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  if (session?.user?.role !== "SUPER_ADMIN") return null;
  const displayName = userName || (session?.user as any)?.name || "Kullanıcı";
  const dummyCompanies = ['Yılmaztekin Holding', 'Kuzey Yıldızı Lojistik', 'Bosphorus Yazılım', 'Anadolu Üretim Sanayi', 'Güneş Enerji Sistemleri', 'Zirve Finans', 'Marmara Perakende', 'Ege Tarım A.Ş.', 'Kaya İnşaat A.Ş.', 'Gelecek Teknoloji Grubu'];
  const hash = session?.user?.id ? session.user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : 0;
  const tenantName = dummyCompanies[hash % dummyCompanies.length] || "Hiipota Yönetim";
  const initials = displayName
    .split(" ")
    .map((w: string) => w.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end gap-3 select-none">
      {/* Chat Bubble */}
      {isOpen && (
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-100 dark:border-white/5 rounded-3xl p-5 shadow-2xl max-w-xs" style={{ animation: "fadeInUpStagger 0.3s ease forwards" }}>
          <div className="flex justify-between items-start gap-4 mb-3">
            <div className="flex items-center gap-2.5">
              {photoUrl ? (
                <Image src={photoUrl} alt={displayName} width={28} height={28} className="w-7 h-7 rounded-lg object-cover border border-slate-100" />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-[10px] font-black">
                  {initials}
                </div>
              )}
              <div>
                <h4 className="font-black text-slate-800 dark:text-white text-xs leading-tight">{displayName}</h4>
                <p className="text-[9px] text-slate-400 font-bold uppercase italic tracking-wider">{tenantName}</p>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
            Merhaba <span className="font-black text-indigo-600 dark:text-indigo-400">{displayName.split(" ")[0]}</span>! 
            Sayfa geçişlerindeki yükleyici ikonundan güvenlik ayarlarına kadar sistemi istediğin gibi özelleştirebilirsin. Bana her zaman danışabilirsin!
          </p>
          <div className="mt-3 flex items-center gap-1.5 text-[9px] text-indigo-500 font-black uppercase italic">
            <Sparkles className="w-3 h-3" />
            AI Destekli
          </div>
        </div>
      )}

      {/* Mascot Button - Shows profile photo or robot face */}
      <div 
        ref={mascotRef}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 rounded-2xl flex items-center justify-center shadow-xl cursor-pointer transition-all hover:scale-110 active:scale-95 group relative overflow-hidden animate-blob-morph"
        style={{
          background: photoUrl ? "transparent" : "linear-gradient(135deg, #4f46e5, #7c3aed)",
          borderRadius: photoUrl ? undefined : undefined
        }}
      >
        {photoUrl ? (
          <>
            <Image 
              src={photoUrl} 
              alt={displayName} 
              width={64} 
              height={64} 
              className="w-full h-full object-cover rounded-2xl"
            />
            {/* Overlay gradient on hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-indigo-600/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl flex items-end justify-center pb-1.5">
              <Sparkles className="w-4 h-4 text-white drop-shadow-md" />
            </div>
          </>
        ) : (
          <>
            <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            {/* Robot Face SVG */}
            <svg viewBox="0 0 64 64" className="w-12 h-12 transition-transform duration-700 group-hover:rotate-[360deg] pointer-events-none">
              <rect x="12" y="16" width="40" height="32" rx="14" fill="#ffffff" />
              <rect x="15" y="19" width="34" height="26" rx="11" fill="#0f172a" />
              
              <circle cx="24" cy="28" r="6" fill="#3b82f6" />
              <circle cx="24" cy="28" r="3.5" fill="#ffffff" />
              <circle cx={24 + leftPupilPos.x} cy={28 + leftPupilPos.y} r="2" fill="#000000" />

              <circle cx="40" cy="28" r="6" fill="#3b82f6" />
              <circle cx="40" cy="28" r="3.5" fill="#ffffff" />
              <circle cx={40 + rightPupilPos.x} cy={28 + rightPupilPos.y} r="2" fill="#000000" />

              <path d="M28 37 Q32 40 36 37" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              
              <circle cx="18" cy="35" r="2.5" fill="#ec4899" opacity="0.6" />
              <circle cx="46" cy="35" r="2.5" fill="#ec4899" opacity="0.6" />
            </svg>
          </>
        )}

        {/* Notification badge */}
        {!isOpen && (
          <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[9px] w-4 h-4 flex items-center justify-center rounded-full font-black border-2 border-white dark:border-slate-900 animate-pulse shadow-sm">
            1
          </span>
        )}

        {/* Pulse ring behind */}
        <span className="pulse-wave-ring text-indigo-400 !inset-[-6px]" />
      </div>
    </div>
  );
}
