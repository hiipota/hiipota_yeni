import React from "react";
import {
  Trophy, Car, Rocket, Flame, Heart, Star, Plane, Ghost, Orbit, User as UserIcon,
  Cat, Dog, Turtle, Rabbit, Train, Image as ImageIcon, Sparkles
} from "lucide-react";

export const TurkishFlagIcon = ({ className = "w-7 h-7" }: { className?: string }) => {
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

export const barStylesMap: Record<string, { style: React.CSSProperties; className?: string }> = {
  aurora: {
    style: {
      background: "linear-gradient(90deg, #10b981, #3b82f6, #8b5cf6, #14b8a6, #10b981)",
      backgroundSize: "400% 100%",
    },
    className: "animate-bar-aurora",
  },
  liquid_gold: {
    style: {
      background: "linear-gradient(135deg, #fbbf24 0%, #b45309 50%, #fbbf24 100%)",
      backgroundSize: "200% 200%",
      boxShadow: "0 0 10px rgba(251, 191, 36, 0.4)",
    },
    className: "animate-bar-gold",
  },
  galactic: {
    style: {
      backgroundColor: "#020617",
      backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px), radial-gradient(circle, #93c5fd 1px, transparent 1px)",
      backgroundSize: "20px 20px, 30px 30px",
      backgroundPosition: "0 0, 15px 15px",
    },
    className: "animate-bar-stars",
  },
  train_track: {
    style: {
      backgroundImage: "linear-gradient(to bottom, transparent 2px, #cbd5e1 2px, #cbd5e1 4px, transparent 4px, transparent 6px, #cbd5e1 6px, #cbd5e1 8px, transparent 8px), repeating-linear-gradient(90deg, transparent 0px, transparent 6px, #451a03 6px, #451a03 12px)",
      backgroundColor: "#292524",
    },
    className: "animate-bar-stripes",
  },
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

export const loaderKeyframes = `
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
  @keyframes auroraMove {
    0% { background-position: 0% 50%; }
    50% { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }
  .animate-bar-aurora {
    animation: auroraMove 4s ease infinite !important;
  }
  @keyframes goldShine {
    0% { background-position: 0% 0%; }
    50% { background-position: 100% 100%; }
    100% { background-position: 0% 0%; }
  }
  .animate-bar-gold {
    animation: goldShine 3s ease infinite !important;
  }
  @keyframes starsMove {
    from { background-position: 0 0, 15px 15px; }
    to { background-position: -40px 0, -25px 15px; }
  }
  .animate-bar-stars {
    animation: starsMove 2s linear infinite !important;
  }
  @keyframes flap {
    0% { transform: scaleX(1) rotate(-10deg); }
    100% { transform: scaleX(0.2) rotate(10deg); }
  }
  @keyframes flap-reverse {
    0% { transform: scaleX(1) rotate(10deg); }
    100% { transform: scaleX(0.2) rotate(-10deg); }
  }
  .animate-flap {
    transform-origin: right center;
    animation: flap 0.3s ease-in-out infinite alternate !important;
  }
  .animate-flap-reverse {
    transform-origin: left center;
    animation: flap-reverse 0.3s ease-in-out infinite alternate !important;
  }
`;

/** Eski slow/normal/fast veya 1–100 arası hız değerini normalize eder */
export function normalizeLoaderSpeed(speed: string | number | undefined): number {
  if (speed === "slow") return 25;
  if (speed === "fast") return 85;
  if (speed === "normal") return 50;
  const n = Number(speed);
  if (!Number.isFinite(n)) return 50;
  return Math.min(100, Math.max(1, Math.round(n)));
}

/** Yükleme çubuğu tick aralığı (ms) — düşük = daha hızlı */
export function loaderSpeedToTickMs(speed: string | number | undefined): number {
  const n = normalizeLoaderSpeed(speed);
  return Math.round(220 - ((n - 1) * (185 / 99)));
}

/** Önizleme simülasyonu için tam döngü süresi (ms) */
export function loaderSpeedToPreviewDurationMs(speed: string | number | undefined): number {
  const n = normalizeLoaderSpeed(speed);
  return Math.round(8000 - ((n - 1) * (7500 / 99)));
}

export const LOADER_SETTINGS_KEYS = [
  "loaderIcon",
  "loaderAllowProfilePhoto",
  "loaderBarStyle",
  "loaderBarTrail",
  "loaderSoundEnabled",
  "loaderSoundType",
  "loaderSoundVolume",
  "loaderSpeed",
  "loaderPerformanceMode",
] as const;

export type LoaderSettingsPayload = Partial<
  Record<(typeof LOADER_SETTINGS_KEYS)[number], string | number | boolean>
>;

export const getLoaderIcon = (
  id: string, 
  opts: { isTrail?: boolean, isSuperAdmin?: boolean, logoUrl?: string | null, profilePhotoUrl?: string | null, performanceMode?: boolean }
) => {
  const { isTrail = false, isSuperAdmin = false, logoUrl = null, profilePhotoUrl = null, performanceMode = false } = opts;
  
  const sizeClass = isTrail ? "w-4.5 h-4.5" : "w-5.5 h-5.5";
  const containerSize = "w-7 h-7";
  const dropShadow = performanceMode ? "" : "drop-shadow";
  const shadowMd = performanceMode ? "" : "drop-shadow-md";

  switch (id) {
    case "swan":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          <svg viewBox="0 0 64 64" className={`w-6 h-6 text-white ${shadowMd} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`} style={{ animationDuration: '3s' }}>
            <path d="M 20 40 C 10 40 10 50 20 50 C 30 50 35 45 40 40 C 45 35 45 20 50 15 C 55 10 60 15 55 20 C 50 25 45 40 30 50 C 15 60 5 50 10 40 Z" fill="#f8fafc" />
            <circle cx="51" cy="17" r="1.5" fill="#0f172a" />
            <path d="M 54 18 Q 58 20 56 22 L 53 19 Z" fill="#fb923c" />
          </svg>
          {!isTrail && !performanceMode && (
            <>
              <div className="absolute -bottom-1 left-2 w-4 h-0.5 border-b border-blue-400/50 rounded-[50%] animate-ping opacity-60" style={{ animationDuration: '2s' }} />
              <div className="absolute -bottom-1.5 left-1 w-6 h-1 border-b border-blue-300/40 rounded-[50%] animate-ping opacity-40" style={{ animationDuration: '2s', animationDelay: '0.5s' }} />
            </>
          )}
        </div>
      );
    case "shooting_star":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          <svg viewBox="0 0 64 64" className={`w-6 h-6 text-yellow-300 ${performanceMode ? "" : "drop-shadow-[0_0_8px_rgba(253,224,71,0.8)]"} ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}>
            <path d="M 32 10 L 38 25 L 54 25 L 41 35 L 46 50 L 32 40 L 18 50 L 23 35 L 10 25 L 26 25 Z" fill="currentColor" />
          </svg>
          {!isTrail && !performanceMode && (
            <>
              <div className="absolute top-1/2 -left-4 w-6 h-0.5 bg-gradient-to-r from-transparent to-yellow-400 rounded-full" />
              <Sparkles className="absolute -top-2 -left-2 w-3 h-3 text-yellow-200 animate-spin" style={{ animationDuration: '3s' }} />
              <Sparkles className="absolute -bottom-2 -left-3 w-2 h-2 text-yellow-100 animate-spin" style={{ animationDuration: '2s' }} />
            </>
          )}
        </div>
      );
    case "butterfly":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          <svg viewBox="0 0 64 64" className={`w-6 h-6 ${shadowMd}`}>
            <g className={!isTrail && !performanceMode ? "animate-flap" : ""}>
              <path d="M 32 32 Q 10 10 5 30 Q 15 40 32 32 Z" fill="#d946ef" opacity="0.8" />
              <path d="M 32 32 Q 10 50 15 60 Q 25 50 32 32 Z" fill="#c026d3" opacity="0.8" />
            </g>
            <g className={!isTrail && !performanceMode ? "animate-flap-reverse" : ""}>
              <path d="M 32 32 Q 54 10 59 30 Q 49 40 32 32 Z" fill="#d946ef" opacity="0.8" />
              <path d="M 32 32 Q 54 50 49 60 Q 39 50 32 32 Z" fill="#c026d3" opacity="0.8" />
            </g>
            <rect x="31" y="25" width="2" height="15" rx="1" fill="#4a044e" />
          </svg>
        </div>
      );
    case "arrow":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          <svg viewBox="0 0 100 100" className={`w-6 h-6 text-slate-700 ${shadowMd} ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}>
            <line x1="10" y1="50" x2="80" y2="50" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
            <polygon points="80,35 100,50 80,65" fill="currentColor" />
            <line x1="15" y1="50" x2="0" y2="35" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <line x1="25" y1="50" x2="10" y2="35" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <line x1="15" y1="50" x2="0" y2="65" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <line x1="25" y1="50" x2="10" y2="65" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          </svg>
        </div>
      );
    case "magic_carpet":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          <svg viewBox="0 0 64 32" className={`w-6 h-6 ${shadowMd} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`} style={{ animationDuration: '2s' }}>
            <path d="M4 20 Q 20 8, 32 20 T 60 20 L 58 24 Q 42 12, 30 24 T 2 24 Z" fill="#8b5cf6" />
            <path d="M8 21 Q 20 11, 32 21 T 56 21" stroke="#fbbf24" strokeWidth="1.5" fill="none" />
            <line x1="4" y1="20" x2="1" y2="22" stroke="#fbbf24" strokeWidth="1" />
            <line x1="2" y1="24" x2="0" y2="26" stroke="#fbbf24" strokeWidth="1" />
            <line x1="60" y1="20" x2="63" y2="22" stroke="#fbbf24" strokeWidth="1" />
            <line x1="58" y1="24" x2="61" y2="26" stroke="#fbbf24" strokeWidth="1" />
          </svg>
          {!isTrail && !performanceMode && <Sparkles className="absolute -top-1 right-0 w-2 h-2 text-yellow-400 animate-pulse" />}
        </div>
      );
    case "steam_train":
      return (
        <div className={`${containerSize} flex items-center justify-center ${dropShadow} relative`}>
          {!isTrail && !performanceMode && (
            <>
              <div className="absolute -top-1 right-2 w-1 h-1 bg-stone-400 rounded-full animate-ping opacity-70" style={{ animationDuration: '1s' }} />
              <div className="absolute -top-3 right-3 w-1.5 h-1.5 bg-stone-400 rounded-full animate-ping opacity-50" style={{ animationDuration: '1s', animationDelay: '0.3s' }} />
              <div className="absolute -top-5 right-4 w-2 h-2 bg-stone-400 rounded-full animate-ping opacity-30" style={{ animationDuration: '1s', animationDelay: '0.6s' }} />
            </>
          )}
          <span className={`text-xl inline-block transform -scale-x-100 ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}>🚂</span>
        </div>
      );
    case "train":
      return (
        <div className={`${containerSize} text-stone-600 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}>
          <Train className="w-4.5 h-4.5" />
        </div>
      );
    case "logo":
      if (isSuperAdmin) {
        return <TurkishFlagIcon className={isTrail ? "w-4.5 h-4.5" : "w-7 h-7"} />;
      }
      if (logoUrl) {
        return (
          <div className={`${containerSize} rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}>
            <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-0.5" />
          </div>
        );
      }
      return (
        <div className={`${containerSize} rounded-lg overflow-hidden bg-white border border-slate-200 flex items-center justify-center shadow ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}>
          <ImageIcon className="w-4 h-4 text-indigo-500" />
        </div>
      );
    case "profilePhoto":
      if (profilePhotoUrl) {
        return (
          <div className={`${containerSize} rounded-full overflow-hidden bg-white border border-slate-100 flex items-center justify-center shadow ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}>
            <img src={profilePhotoUrl} alt="Profil" className="w-full h-full object-cover" />
          </div>
        );
      }
      return (
        <div className={`${containerSize} rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow text-white ${!isTrail && !performanceMode ? "animate-pulse" : ""} border border-white`}>
          <UserIcon className="w-3.5 h-3.5" />
        </div>
      );
    case "flag_tr":
      return <TurkishFlagIcon className={isTrail ? "w-4.5 h-4.5" : "w-7 h-7"} />;
    case "cat":
      return <div className={`${containerSize} text-amber-600 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Cat className="w-4.5 h-4.5" /></div>;
    case "dog":
      return <div className={`${containerSize} text-indigo-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}><Dog className="w-4.5 h-4.5" /></div>;
    case "turtle":
      return <div className={`${containerSize} text-emerald-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Turtle className="w-4.5 h-4.5" /></div>;
    case "rabbit":
      return <div className={`${containerSize} text-pink-400 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Rabbit className="w-4.5 h-4.5" /></div>;
    case "ball":
      return <div className={`${containerSize} bg-amber-500 rounded-full flex items-center justify-center shadow text-white ${!isTrail && !performanceMode ? "animate-spin" : ""}`}><Trophy className="w-3.5 h-3.5" /></div>;
    case "car":
      return <div className={`${containerSize} text-rose-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Car className="w-4.5 h-4.5" /></div>;
    case "rocket":
      return <div className={`${containerSize} text-orange-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Rocket className="w-4 h-4 rotate-45" /></div>;
    case "flame":
      return <div className={`${containerSize} bg-gradient-to-t from-red-600 to-orange-400 rounded-full flex items-center justify-center shadow text-white ${!isTrail && !performanceMode ? "animate-pulse" : ""}`}><Flame className="w-3.5 h-3.5" /></div>;
    case "heart":
      return <div className={`${containerSize} text-pink-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-ping" : ""}`}><Heart className="w-4 h-4 fill-pink-500" /></div>;
    case "star":
      return <div className={`${containerSize} text-yellow-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-spin" : ""}`}><Star className="w-4 h-4 fill-yellow-400" /></div>;
    case "plane":
      return <div className={`${containerSize} text-sky-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Plane className="w-4 h-4 -rotate-12" /></div>;
    case "ghost":
      return <div className={`${containerSize} text-violet-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-bounce" : ""}`}><Ghost className="w-4 h-4" /></div>;
    case "orbit":
      return <div className={`${containerSize} text-cyan-500 flex items-center justify-center ${dropShadow} ${!isTrail && !performanceMode ? "animate-spin" : ""}`}><Orbit className="w-4 h-4" /></div>;
    default:
      return <div className="w-3 h-3 bg-indigo-600 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />;
  }
};

let globalAudioContext: any = null;
const getAudioContext = () => {
  if (typeof window === "undefined") return null;
  if (!globalAudioContext) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) globalAudioContext = new AudioCtx();
  }
  return globalAudioContext;
};

export const playLoaderChime = (loaderSoundType: string, loaderSoundVolume: number) => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    if (loaderSoundType === "flight_attendant") {
      const vol = 0.4 * (loaderSoundVolume / 50);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.0);
      
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 2.0);
    } else if (loaderSoundType === "train") {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const osc3 = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc1.connect(gainNode);
      osc2.connect(gainNode);
      osc3.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc1.type = "square";
      osc2.type = "square";
      osc3.type = "square";
      osc1.frequency.setValueAtTime(311.13, ctx.currentTime);
      osc2.frequency.setValueAtTime(369.99, ctx.currentTime);
      osc3.frequency.setValueAtTime(415.30, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.01, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.08 * (loaderSoundVolume / 50), ctx.currentTime + 0.1);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc1.start(); osc2.start(); osc3.start();
      osc1.stop(ctx.currentTime + 0.6);
      osc2.stop(ctx.currentTime + 0.6);
      osc3.stop(ctx.currentTime + 0.6);
    } else if (loaderSoundType === "arrow") {
      const vol = 0.15 * (loaderSoundVolume / 50);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      
      const bufferSize = ctx.sampleRate * 0.1;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = buffer;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = "bandpass";
      noiseFilter.frequency.value = 1200;
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(vol * 1.5, ctx.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noiseSource.start();
    } else if (loaderSoundType === "wind_chime") {
      const vol = 0.05 * (loaderSoundVolume / 50);
      const freqs = [1200, 1500, 1800, 2200];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const startTime = ctx.currentTime + i * 0.15 + Math.random() * 0.05;
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.5);
        osc.start(startTime);
        osc.stop(startTime + 1.5);
      });
    } else if (loaderSoundType === "magic") {
      const vol = 0.04 * (loaderSoundVolume / 50);
      const freqs = [800, 1000, 1200, 1600, 2000, 2400, 3000];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        const startTime = ctx.currentTime + i * 0.04;
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
        osc.start(startTime);
        osc.stop(startTime + 0.3);
      });
    } else if (loaderSoundType === "zen") {
      const vol = 0.8 * (loaderSoundVolume / 50);
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(432, ctx.currentTime);
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(432, ctx.currentTime);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(3, ctx.currentTime);
      lfoGain.gain.setValueAtTime(5, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfoGain.connect(osc2.frequency);
      lfo.start();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.0);
      osc.start();
      osc2.start();
      osc.stop(ctx.currentTime + 3.0);
      osc2.stop(ctx.currentTime + 3.0);
      lfo.stop(ctx.currentTime + 3.0);
    } else {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.08 * (loaderSoundVolume / 50), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    }
  } catch (e) {
    console.error("Chime error:", e);
  }
};
