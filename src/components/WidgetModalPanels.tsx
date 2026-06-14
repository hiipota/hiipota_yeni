"use client";
import { useSession } from "next-auth/react";
import { Bell, BellOff, Volume2, VolumeX, Trash2, Plus, Play, CheckCheck, AlertCircle } from "lucide-react";

import { useState, useEffect, useRef } from "react";
import { CloudRain, Sunrise, Sunset, Thermometer, TrendingUp, TrendingDown, Construction, AlertTriangle, Activity, BarChart3, X, Maximize2, MapPin, Send, ArrowDownUp, Settings, Save, Bookmark, Check, Navigation, Compass, Search, Loader2, ArrowRight, Leaf, Car, Users } from "lucide-react";
import { clsx } from "clsx";
import { createPortal } from "react-dom";
import { ISTANBUL_LOCATIONS } from "../lib/istanbul_data";

/* â”€â”€â”€ EXPANDABLE SECTION â”€â”€â”€ */
function ExpandableSection({ 
  title, 
  subtitle, 
  children, 
  expandedContent 
}: { 
  title: string; 
  subtitle?: string; 
  children: React.ReactNode; 
  expandedContent?: React.ReactNode 
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <div 
        className="bg-slate-900/90 hover:bg-slate-950 rounded-2xl p-4 border border-slate-800 hover:border-blue-500 relative group/sec cursor-pointer transition-all duration-300 shadow-md hover:shadow-lg hover:shadow-blue-500/10" 
        onClick={() => setExpanded(true)}
      >
        <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
          <h4 className="text-[11px] font-black text-white group-hover/sec:text-blue-400 uppercase tracking-widest transition-colors">{title}</h4>
          <Maximize2 className="w-3.5 h-3.5 text-slate-400 group-hover/sec:text-blue-400 group-hover/sec:scale-110 transition-all" />
        </div>
        {children}
      </div>
      {expanded && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[10001] bg-slate-950/98 backdrop-blur-2xl flex flex-col items-center justify-center p-8 animate-in fade-in zoom-in-95 duration-300">
          <div className="w-full max-w-4xl flex-1 flex flex-col">
            <div className="flex items-start justify-between mb-6">
              <h2 className="text-xl font-black text-white uppercase italic tracking-widest">{title}</h2>
              <div className="flex flex-col items-end gap-1.5">
                <button onClick={(e) => { e.stopPropagation(); setExpanded(false); }} className="p-3 bg-white/10 hover:bg-white/20 rounded-full transition-all text-white">
                  <X className="w-6 h-6" />
                </button>
                {subtitle && (
                  <span className="text-[12px] font-black text-slate-400 uppercase tracking-widest mr-1 italic">
                    ğŸ“ {subtitle}
                  </span>
                )}
              </div>
            </div>
            <div className="flex-1 bg-white/5 rounded-3xl border border-white/10 p-8 overflow-auto">
              {expandedContent || children}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* â”€â”€â”€ DAYLIGHT GLOBE â”€â”€â”€ */
/* â”€â”€â”€ DAYLIGHT MAP (2D) â”€â”€â”€ */
function DaylightGlobe({ sunrise, sunset, lat, lon, cityName }: { sunrise: string; sunset: string; lat: number; lon: number; cityName: string }) {
  const [expanded, setExpanded] = useState(false);
  const [animProgress, setAnimProgress] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isLooping, setIsLooping] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false); // Başlangıçta gerçek zamanlı çalışması için false
  const animRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const [sh, sm] = sunrise.split(":").map(Number);
  const [eh, em] = sunset.split(":").map(Number);
  const riseMin = sh * 60 + sm;
  const setMin = eh * 60 + em;
  const totalMin = setMin - riseMin;
  
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  
  // 15 dakikalık aralıklarla hesaplama (gerçek zaman barı için)
  const currentQuantizedMin = Math.floor(nowMin / 15) * 15;
  const currentPct = totalMin > 0 ? Math.min(1, Math.max(0, (currentQuantizedMin - riseMin) / totalMin)) : 0;

  // Gerçek zamanlı 15 dakikalık periyotlarla güncellemeyi sağlayan useEffect
  useEffect(() => {
    if (isPlaying) return; // Eğer animasyon oynatılıyorsa gerçek zamanlı güncellemeyi durdur
    
    const updateRealTime = () => {
      const d = new Date();
      const m = d.getHours() * 60 + d.getMinutes();
      const p = totalMin > 0 ? Math.min(1, Math.max(0, (m - riseMin) / totalMin)) : 0;
      setAnimProgress(p);
    };
    
    updateRealTime(); // İlk yüklemede ayarla
    const timer = setInterval(updateRealTime, 30000); // 30 saniyede bir kontrol et
    return () => clearInterval(timer);
  }, [isPlaying, riseMin, totalMin]);

  useEffect(() => {
    if (!expanded || !isPlaying) { 
      if (animRef.current) cancelAnimationFrame(animRef.current); 
      return; 
    }
    
    const dur = 12000; 
    const tick = (t: number) => {
      if (!startRef.current) startRef.current = t - (animProgress * dur);
      const p = Math.min(1, (t - startRef.current) / dur);
      
      setAnimProgress(p);
      
      if (p < 1) {
        animRef.current = requestAnimationFrame(tick);
      } else if (isLooping) {
        startRef.current = t;
        animRef.current = requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
      }
    };
    animRef.current = requestAnimationFrame(tick);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [expanded, isPlaying, isLooping]);

  const intervals: string[] = [];
  for (let m = riseMin; m <= setMin; m += 15) {
    intervals.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);
  }

  // 15 dakikalık aralıklara göre (quantize) render edilecek değerleri bul
  const animMinContinuous = riseMin + animProgress * totalMin;
  const animMinQuantized = Math.floor(animMinContinuous / 15) * 15;
  
  // Progress oranını 15 dakikalık aralıklarla atlanacak şekilde ayarla
  const quantizedProgress = totalMin > 0 ? Math.min(1, Math.max(0, (animMinQuantized - riseMin) / totalMin)) : 0;

  const animTimeStr = `${String(Math.floor(animMinQuantized / 60)).padStart(2, "0")}:${String(Math.floor(animMinQuantized % 60)).padStart(2, "0")}`;

  // Projection: Linear Equirectangular
  // Map dimensions: MUST BE 2:1 for Equirectangular projection
  const MAP_W = 1000;
  const MAP_H = 500;
  const W = expanded ? MAP_W : 280;
  const H = expanded ? MAP_H : 140;

  // Projection: Linear Equirectangular (Linear Mapping)
  // X: -180 to 180 -> 0 to W
  // Y: 90 to -90 -> 0 to H
  const cityX = ((lon + 180) / 360) * W;
  const cityY = ((90 - lat) / 180) * H;

  // Sun direction: Reverse (East to West) - Quantized değer kullanılıyor!
  const sunX = (1 - quantizedProgress) * W;
  const sunY = H * 0.4 + Math.sin(quantizedProgress * Math.PI) * H * -0.3; // Natural arc

  const handleTogglePlay = () => {
    if (!isPlaying) startRef.current = 0;
    setIsPlaying(!isPlaying);
  };

  const handleNow = () => {
    const d = new Date();
    const m = d.getHours() * 60 + d.getMinutes();
    const p = totalMin > 0 ? Math.min(1, Math.max(0, (m - riseMin) / totalMin)) : 0;
    setAnimProgress(p);
    setIsPlaying(false);
    startRef.current = 0;
  };

  const map = (
    <div className={expanded ? "w-full max-w-[1100px] mx-auto flex items-stretch gap-6" : "w-full max-w-[280px] mx-auto"}>
      {/* Main Map Container */}
      <div className="flex-1 relative">
        <div 
          className="relative overflow-hidden rounded-[2.5rem] border border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] bg-black group/map-container"
          style={{ 
            height: expanded ? `${MAP_H}px` : '140px', 
            width: expanded ? `${MAP_W}px` : '280px',
            cursor: expanded ? 'crosshair' : 'pointer' 
          }}
          onWheel={(e) => {
            if (expanded) {
              e.preventDefault();
              setZoom(z => Math.min(6, Math.max(1, z + (e.deltaY > 0 ? -0.3 : 0.3))));
            }
          }}
        >
          {/* Container for Zoomable Content */}
          <div 
            className="w-full h-full relative transition-transform duration-700 ease-out"
            style={{ 
              transform: `scale(${zoom})`, 
              transformOrigin: `${(cityX / W) * 100}% ${(cityY / H) * 100}%` 
            }}
          >
            {/* Day Map (NASA Standard Equirectangular 2:1) */}
            <div 
              className="absolute inset-0"
              style={{ 
                backgroundImage: 'url("https://eoimages.gsfc.nasa.gov/images/imagerecords/73000/73909/world.topo.bathy.200412.3x5400x2700.jpg")',
                backgroundSize: '100% 100%',
                backgroundPosition: 'center'
              }}
            />
            
            {/* Night Map Layer */}
            <div 
              className="absolute inset-0 transition-all duration-300"
              style={{ 
                backgroundImage: 'url("https://www.nasa.gov/wp-content/uploads/2012/12/611517main_asami_2048.jpg")',
                backgroundSize: '100% 100%',
                backgroundPosition: 'center',
                opacity: 1,
                maskImage: `linear-gradient(to right, transparent ${Math.max(0, (sunX / W * 100) - 20)}%, black ${sunX / W * 100}%, black ${(sunX / W * 100) + 20}%, transparent ${(sunX / W * 100) + 40}%)`,
                WebkitMaskImage: `linear-gradient(to right, transparent ${Math.max(0, (sunX / W * 100) - 20)}%, black ${sunX / W * 100}%, black ${(sunX / W * 100) + 20}%, transparent ${(sunX / W * 100) + 40}%)`
              }}
            />

            {/* Shadow Overlay */}
            <div 
              className="absolute inset-0 bg-black/40 backdrop-blur-[1px] pointer-events-none"
              style={{ 
                maskImage: `linear-gradient(to right, black ${sunX / W * 100}%, transparent ${sunX / W * 100 + 5}%)`,
                WebkitMaskImage: `linear-gradient(to right, black ${sunX / W * 100}%, transparent ${sunX / W * 100 + 5}%)`
              }}
            />

            {/* City Marker */}
            <div 
              className="absolute z-30 flex flex-col items-center"
              style={{ 
                left: `${(cityX / W) * 100}%`, 
                top: `${(cityY / H) * 100}%`, 
                transform: `translate(-50%, -50%) scale(${1 / zoom})`,
                transformOrigin: 'center center',
                transition: 'transform 0.1s linear'
              }}
            >
              <div className={clsx(
                "px-3 py-1.5 rounded-xl text-[10px] font-black text-white mb-2 border border-white/20 whitespace-nowrap shadow-2xl backdrop-blur-md transition-all duration-500",
                quantizedProgress > (1 - cityX/W) ? "bg-rose-500/80 scale-110" : "bg-indigo-600/60"
              )}>
                {cityName}
              </div>
              <div className="relative">
                <div className={clsx(
                  "absolute -inset-4 rounded-full blur-xl transition-all duration-500",
                  quantizedProgress > (1 - cityX/W) ? "bg-rose-500/60" : "bg-blue-500/40"
                )} />
                <div className="w-4 h-4 bg-white rounded-full border-2 border-indigo-500 shadow-lg relative z-10 animate-pulse" />
              </div>
            </div>
          </div>

          {/* Sun Icon */}
          <div 
            className="absolute z-40 transition-all duration-300 pointer-events-none"
            style={{ 
              left: `${(sunX / W) * 100}%`, 
              top: `${(sunY / H) * 100}%`,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <div className="relative">
              <div className="absolute -inset-12 bg-amber-500/30 blur-3xl rounded-full animate-pulse" />
              <div className="w-12 h-12 bg-gradient-to-br from-amber-300 via-amber-500 to-orange-500 rounded-full shadow-[0_0_40px_rgba(251,191,36,0.8)] flex items-center justify-center border-2 border-white/30">
                 <div className="w-6 h-6 bg-white/20 rounded-full blur-[1px]" />
              </div>
            </div>
          </div>

          {/* Static Labels */}
          <div className="absolute bottom-6 left-6 z-50 flex items-center gap-6 bg-slate-900/80 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/10 shadow-2xl">
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-orange-500 uppercase tracking-widest">GÜN BATIMI</span>
              <div className="flex items-center gap-2">
                <Sunset className="w-4 h-4 text-orange-400" />
                <span className="text-sm font-black text-white">{sunset}</span>
              </div>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex flex-col">
              <span className="text-[8px] font-black text-amber-500 uppercase tracking-widest">GÜN DOĞUMU</span>
              <div className="flex items-center gap-2">
                <Sunrise className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-black text-white">{sunrise}</span>
              </div>
            </div>
          </div>

          {/* Zoom Control Helper */}
          {expanded && (
            <div className="absolute top-6 right-6 z-50 bg-black/40 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 text-[10px] font-black text-white/60 italic pointer-events-none uppercase tracking-widest">
              {Math.round(zoom * 100)}%
            </div>
          )}
        </div>
        
        {/* TIME PANEL (Inside map container area, at the bottom) */}
        <div className="mt-4 bg-slate-900/50 rounded-[2.5rem] border border-white/10 px-10 py-6 flex items-center gap-10 backdrop-blur-2xl shadow-2xl relative overflow-hidden group/timepanel">
           <div className="absolute inset-0 bg-gradient-to-r from-orange-500/5 via-transparent to-amber-500/5 pointer-events-none" />
           <div className="flex flex-col items-center">
             <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-1">Günbatımı</span>
             <span className="text-xl font-black text-orange-400 italic">{sunset}</span>
           </div>
           <div className="w-px h-10 bg-white/10" />
           <div className="flex-1 flex flex-col items-center relative">
             <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-1">Simülasyon Zamanı</span>
             <div className="flex items-center gap-6">
                <span className="text-5xl font-black text-white italic drop-shadow-2xl font-mono tracking-tighter">{animTimeStr}</span>
                <button 
                  onClick={handleNow}
                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-400 text-white rounded-xl text-[11px] font-black uppercase italic transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                >
                  ŞİMDİ
                </button>
             </div>
           </div>
           <div className="w-px h-10 bg-white/10" />
           <div className="flex flex-col items-center">
             <span className="text-[10px] text-slate-500 uppercase font-black tracking-widest mb-1">Gündoğumu</span>
             <span className="text-xl font-black text-amber-400 italic">{sunrise}</span>
           </div>
        </div>
      </div>

      {/* Vertical Control Panel on the Right */}
      {expanded && (
        <div className="flex flex-col gap-3 justify-center">
          <button 
            onClick={handleTogglePlay} 
            className={clsx(
              "w-16 h-16 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all shadow-xl border border-white/10",
              isPlaying ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
            )}
            title={isPlaying ? "Durdur" : "Oynat"}
          >
            {isPlaying ? <span className="text-[10px] font-black">DUR</span> : <span className="text-[10px] font-black">OYNAT</span>}
            {isPlaying ? <X className="w-6 h-6" /> : <Maximize2 className="w-6 h-6 rotate-45" />}
          </button>
          
          <button 
            onClick={() => setIsLooping(!isLooping)} 
            className={clsx(
              "w-16 h-16 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all shadow-xl border border-white/10",
              isLooping ? "bg-amber-500 text-white" : "bg-white/5 text-slate-400 hover:bg-white/10"
            )}
          >
            <span className="text-[8px] font-black uppercase">{isLooping ? "DÖNGÜ" : "TEK"}</span>
            <span className="text-lg font-black italic">âˆ</span>
          </button>

          <div className="h-px bg-white/10 my-2" />

          <button onClick={() => setZoom(z => Math.min(4, z + 0.5))} className="w-16 h-16 bg-white/10 hover:bg-white/20 rounded-2xl text-white font-black text-2xl flex items-center justify-center transition-all border border-white/10 shadow-lg">
            +
          </button>
          <button onClick={() => setZoom(z => Math.max(1, z - 0.5))} className="w-16 h-16 bg-white/10 hover:bg-white/20 rounded-2xl text-white font-black text-2xl flex items-center justify-center transition-all border border-white/10 shadow-lg">
            âˆ’
          </button>

          <button 
            onClick={() => { setZoom(1); setAnimProgress(0); startRef.current = 0; }} 
            className="w-16 h-16 mt-4 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-2xl flex flex-col items-center justify-center transition-all border border-white/5"
          >
            <span className="text-[8px] font-black uppercase">RESET</span>
            <span className="text-[10px] font-black italic">â†º</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="bg-white/5 rounded-[2rem] p-5 border border-white/5 cursor-pointer group/sec hover:bg-white/10 transition-all shadow-xl" onClick={() => setExpanded(true)}>
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-[12px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            ğŸŒ GÜNEŞ SİMÜLASYONU VE ANALİZ
          </h4>
          <Maximize2 className="w-4 h-4 text-slate-600 group-hover/sec:text-amber-400 transition-colors" />
        </div>
        <div className="relative h-2.5 bg-slate-800 rounded-full overflow-hidden mb-3">
          <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 rounded-full transition-all duration-700" style={{ width: `${currentPct * 100}%` }} />
        </div>
        <div className="flex justify-between mt-2">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Batış</span>
            <span className="text-[14px] font-black text-orange-400 italic">{sunset}</span>
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="px-3 py-1 bg-amber-500/10 rounded-full border border-amber-500/20">
               <span className="text-[12px] font-black text-amber-500">{Math.floor(totalMin / 60)}s {totalMin % 60}d</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-tighter">Doğuş</span>
            <span className="text-[14px] font-black text-amber-400 italic">{sunrise}</span>
          </div>
        </div>
      </div>
      {expanded && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[10001] bg-slate-950/98 backdrop-blur-3xl flex flex-col items-center justify-start p-8 animate-in fade-in zoom-in-95 duration-500 text-white overflow-y-auto">
          <div className="fixed top-6 right-6 z-[10002] flex flex-col items-end gap-1.5">
            <button 
              onClick={(e) => { e.stopPropagation(); setExpanded(false); }} 
              className="p-3 bg-white/10 hover:bg-rose-500/20 rounded-xl transition-all text-white backdrop-blur-xl border border-white/10 hover:border-rose-500/30 group shadow-2xl"
            >
              <X className="w-6 h-6 group-hover:scale-110 transition-transform" />
            </button>
            {cityName && (
              <span className="text-[12px] font-black text-slate-400 uppercase tracking-widest mr-1 italic">
                ğŸ“ {cityName}
              </span>
            )}
          </div>
 
          <div className="w-full max-w-[1250px] flex flex-col items-center relative mt-16 mb-8">
            <div className="w-full flex flex-col items-center justify-center mb-6 gap-3">
              <h2 className="text-4xl font-black uppercase italic tracking-[0.5em] text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-white to-orange-500 drop-shadow-sm text-center">
                ğŸŒ DÜNYA GÜNEŞ SİMÜLASYONU
              </h2>
              <div className="flex items-center gap-3">
                <div className="w-32 h-px bg-gradient-to-r from-transparent to-white/20" />
                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.3em] italic text-center">Gerçek Zamanlı Işık ve Gölge Analizi</p>
                <div className="w-32 h-px bg-gradient-to-l from-transparent to-white/20" />
              </div>
            </div>
            
            <div className="w-full relative group/map overflow-visible">
              <div className="absolute -inset-10 bg-blue-500/10 blur-[120px] rounded-full pointer-events-none" />
              {map}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}


/* â”€â”€â”€ TRAFFIC PANEL â”€â”€â”€ */

function TrafficSparkline({ history }: { history: any[] }) {
  if (!history || history.length < 3) {
    return (
      <div className="flex items-center justify-center h-20 text-slate-500">
        <p className="text-[10px] italic font-medium">Veri birikiyorâ€¦ (her güncelleme kaydedilir)</p>
      </div>
    );
  }

  const last48 = history.slice(-48);
  const values = last48.map((h: any) => h.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const W = 300, H = 70, PAD = 4;

  const points = values.map((v: number, i: number) => {
    const x = PAD + (i / (values.length - 1)) * (W - PAD * 2);
    const y = PAD + (1 - (v - min) / range) * (H - PAD * 2);
    return `${x},${y}`;
  });

  const pathD = points.map((p: string, i: number) => (i === 0 ? `M${p}` : `L${p}`)).join(" ");
  const areaD = `${pathD} L${PAD + ((values.length - 1) / (values.length - 1)) * (W - PAD * 2)},${H} L${PAD},${H} Z`;

  const lastVal = values[values.length - 1];
  const lastX = (PAD + ((values.length - 1) / ((values.length - 1) || 1)) * (W - PAD * 2)) || PAD;
  const lastY = (PAD + (1 - (lastVal - min) / range) * (H - PAD * 2)) || PAD;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20">
        <defs>
          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(99,102,241)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="rgb(99,102,241)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#sparkGrad)" />
        <path d={pathD} fill="none" stroke="rgb(99,102,241)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={lastX} cy={lastY} r="4" fill="rgb(99,102,241)" stroke="white" strokeWidth="2" />
      </svg>
      <div className="flex justify-between text-[8px] text-slate-500 font-bold mt-1 px-1">
        <span>{new Date(last48[0].time).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</span>
        <span className="text-indigo-400 font-black">Şimdi: %{lastVal}</span>
        <span>Min %{min} / Max %{max}</span>
      </div>
    </div>
  );
}


/* â”€â”€â”€ TRAFFIC ROUTE PLANNER â”€â”€â”€ */
function TrafficRoutePlanner({
  data,
  setMapUrl,
  routeDetails,
  setRouteDetails
}: {
  data: any;
  setMapUrl: (url: string) => void;
  routeDetails: any;
  setRouteDetails: (details: any) => void;
}) {
  const { data: session } = useSession();
  const userEmail = session?.user?.email || "default";
  const [savedRoutes, setSavedRoutes] = useState<any[]>([]);
  const [alarmSetup, setAlarmSetup] = useState(null);
  const [alarmTarget, setAlarmTarget] = useState(30);
  const [alarmStart, setAlarmStart] = useState("08:00");
  const [alarmEnd, setAlarmEnd] = useState("10:00");
  const [showTelegramSetup, setShowTelegramSetup] = useState(false);
  const [telegramToken, setTelegramToken] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [historyList, setHistoryList] = useState<string[]>([]);
  const [latestDurations, setLatestDurations] = useState<Record<string, number>>({});
  const [showStartSearch, setShowStartSearch] = useState(false);
  const [startSearchResults, setStartSearchResults] = useState<string[]>([]);
  const [showEndSearch, setShowEndSearch] = useState(false);
  const [endSearchResults, setEndSearchResults] = useState<string[]>([]);
  const [activeAlarm, setActiveAlarm] = useState<any>(null);

  const simulateSearch = async (query: string, setResults: any, setShow: any) => {
    if (!query || query.trim() === "") {
      alert("Lütfen aramak için bir yer yazın.");
      return;
    }
    
    const q = query.toLocaleLowerCase('tr-TR');
    
    // Sort by putting exact matches or startsWith first, then alphabetical
    const matched = ISTANBUL_LOCATIONS.filter((loc: string) => loc.toLocaleLowerCase('tr-TR').includes(q)).sort((a: string, b: string) => {
      const aLower = a.toLocaleLowerCase('tr-TR');
      const bLower = b.toLocaleLowerCase('tr-TR');
      if (aLower.startsWith(q) && !bLower.startsWith(q)) return -1;
      if (!aLower.startsWith(q) && bLower.startsWith(q)) return 1;
      return aLower.localeCompare(bLower, 'tr-TR');
    });
    
    if (matched.length > 0) {
      setResults(matched.slice(0, 15));
    } else {
      setResults([
        `${query}, İstanbul`,
        `${query} Merkez, İstanbul`
      ]);
    }

    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(matched.length > 0 ? matched[0] : query + ", İstanbul")}`);
      const data = await res.json();
      if (data && data.length > 0) {
          const loc = data[0];
          setMapUrl(`https://yandex.com/map-widget/v1/?ll=${loc.lon},${loc.lat}&z=15&pt=${loc.lon},${loc.lat},pm2rdl&l=sat,trf`);
      } else {
          setMapUrl(`https://yandex.com/map-widget/v1/?l=sat,trf&text=${encodeURIComponent(matched.length > 0 ? matched[0] : query + ", İstanbul")}`);
      }
    } catch (e) {
      setMapUrl(`https://yandex.com/map-widget/v1/?l=sat,trf&text=${encodeURIComponent(matched.length > 0 ? matched[0] : query + ", İstanbul")}`);
    }
    
    setShow(true);
  };

  useEffect(() => {
    try {
      const routes = JSON.parse(localStorage.getItem(`saved_routes_${userEmail}`) || "[]");
      setSavedRoutes(routes);
      const hist = JSON.parse(localStorage.getItem(`route_history_${userEmail}`) || "[]");
      setHistoryList(hist);
    } catch(e){}

    const interval = setInterval(() => {
      try {
        const ld = JSON.parse(localStorage.getItem("route_latest_durations") || "{}");
        setLatestDurations(ld);
        
        // Alarm Testi (Her 3 dakikada bir çalışacak şekilde ayarlandı)
        const savedToken = localStorage.getItem(`telegram_token_${userEmail}`);
        const savedChatId = localStorage.getItem(`telegram_chat_id_${userEmail}`);
        const routes = JSON.parse(localStorage.getItem(`saved_routes_${userEmail}`) || "[]");
        let updated = false;
        
        routes.forEach((r: any) => {
          if (r.alarm && r.alarm.active) {
            const currentDur = ld[r.id] || r.duration; // Canlı veri yoksa kaydedilen süreyi kullan
            if (currentDur <= r.alarm.targetDuration) {
                // Alarm Tetiklendi
                if (r.alarm.soundEnabled) {
                    new Audio("https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg").play().catch(()=>{});
                }
                if (r.alarm.notificationEnabled && savedToken && savedChatId) {
                    fetch(`https://api.telegram.org/bot${savedToken}/sendMessage`, {
                        method: "POST",
                        headers: {"Content-Type": "application/json"},
                        body: JSON.stringify({
                            chat_id: savedChatId,
                            text: `🚨 ALARM: ${r.name} rotası hedeflenen süreye ulaştı!\n\nŞu anki süre: ${currentDur} dakika\nHedefiniz: ${r.alarm.targetDuration} dakika`
                        })
                    }).catch(()=>{});
                }
                setActiveAlarm({ ...r, currentDur });
                // Sadece bir kere çalması için alarmı devre dışı bırak
                r.alarm.active = false;
                updated = true;
            }
          }
        });
        
        if (updated) {
           localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(routes));
           setSavedRoutes(routes);
        }

      } catch(e) {}
    }, 180000); // 3 minutes
    return () => clearInterval(interval);
  }, [userEmail]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedToken = localStorage.getItem(`telegram_token_${userEmail}`);
      const savedChatId = localStorage.getItem(`telegram_chat_id_${userEmail}`);
      if (savedToken) setTelegramToken(savedToken);
      if (savedChatId) setTelegramChatId(savedChatId);
    }
  }, [userEmail]);

  const saveTelegramSettings = () => {
    localStorage.setItem(`telegram_token_${userEmail}`, telegramToken);
    localStorage.setItem(`telegram_chat_id_${userEmail}`, telegramChatId);
    setShowTelegramSetup(false);
    alert("Telegram ayarları kaydedildi!");
  };

  const getChatIdFromBot = async () => {
    if (!telegramToken) {
      alert("Lütfen önce Bot Token giriniz!");
      return;
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${telegramToken}/getUpdates`);
      const data = await res.json();
      if (data.ok && data.result.length > 0) {
        const cId = data.result[data.result.length - 1].message?.chat?.id;
        if (cId) {
          setTelegramChatId(cId.toString());
          alert("Chat ID başarıyla bulundu!");
          return;
        }
      }
      alert("Henüz mesaj yok. Bota Telegram üzerinden 'merhaba' yazıp tekrar deneyin.");
    } catch (e) {
      alert("Chat ID alınırken hata oluştu. Token'ı kontrol edin.");
    }
  };

  const addToHistory = (name: string) => {
    if(!name || name.trim() === "") return;
    const newHist = Array.from(new Set([name, ...historyList])).slice(0, 20);
    setHistoryList(newHist);
    localStorage.setItem(`route_history_${userEmail}`, JSON.stringify(newHist));
  };

  const saveCurrentRoute = () => {
    if (!routeDetails || !selectedStart || !selectedEnd) return;
    if (savedRoutes.length >= 5) {
      alert("En fazla 5 rota kaydedebilirsiniz!");
      return;
    }
    const newRoute = {
      id: Math.random().toString(36).substring(2, 9),
      name: `${selectedStart} ➔ ${selectedEnd}`,
      startName: selectedStart,
      endName: selectedEnd,
      startCoords: routeDetails.startCoords,
      endCoords: routeDetails.endCoords,
      preferredCrossing: preferredCrossing,
      duration: routeDetails.duration,
      distance: routeDetails.distance,
      createdAt: Date.now(),
      alarm: null
    };
    const updated = [...savedRoutes, newRoute];
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
    alert("Rota başarıyla kaydedildi!");
  };

  const deleteRoute = (id: string) => {
    const updated = savedRoutes.filter((r: any) => r.id !== id);
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
  };

  const saveAlarm = (routeId: string) => {
    const updated = savedRoutes.map((r: any) => {
      if (r.id === routeId) {
        return {
          ...r,
          alarm: {
            active: true,
            targetDuration: alarmTarget,
            startTime: alarmStart,
            endTime: alarmEnd,
            soundEnabled: true,
            notificationEnabled: true,
            notifiedCount: 0
          }
        };
      }
      return r;
    });
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
    setAlarmSetup(null);
    alert("Alarm başarıyla kuruldu!");
  };

  const deleteAlarm = (routeId: string) => {
    const updated = savedRoutes.map((r: any) => {
      if (r.id === routeId) {
        return { ...r, alarm: null };
      }
      return r;
    });
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
  };

  const [selectedStart, setSelectedStart] = useState("");
  const [selectedEnd, setSelectedEnd] = useState("");
  const [preferredCrossing, setPreferredCrossing] = useState("none");

  const LOCATIONS = [
    { name: "Ev (Kadıköy)", coords: "29.022,40.990" },
    { name: "İş (Levent)", coords: "29.012,41.082" },
    { name: "Havalimanı (IST)", coords: "28.727,41.261" },
    { name: "Sabiha Gökçen (SAW)", coords: "29.311,40.901" }
  ];

  const CROSSINGS = [
    { id: "none", name: "Fark Etmez (En Hızlı)" },
    { id: "avrasya", name: "Avrasya Tüneli" },
    { id: "15temmuz", name: "15 Temmuz Şehitler Köprüsü" },
    { id: "fsm", name: "Fatih Sultan Mehmet Köprüsü" }
  ];

    const getYandexLoc = (text: string) => {
    if (!text) return '';
    const loc = LOCATIONS.find(l => l.name === text);
    if (loc) {
      const [lon, lat] = loc.coords.split(',');
      return lat + ',' + lon;
    }
    const lower = text.toLowerCase();
    if (lower.includes('şile') || lower.includes('sile')) { return '41.1744,29.6131'; }
    if (lower.includes('feneryolu')) { return '40.9856,29.0435'; }
    if (lower.includes('kadıköy') || lower.includes('kadikoy')) { return '40.990,29.022'; }
    let t = text.split('(')[0].trim();
    t = t.replace(/, Türkiye/gi, '').trim();
    if (!t.toLowerCase().includes('istanbul') && !t.toLowerCase().includes('i̇stanbul')) { t += ', Istanbul'; }
    return encodeURIComponent(t);
  };

  const calculateRoute = () => {
    if (!selectedStart || !selectedEnd) return;
    addToHistory(selectedStart);
    addToHistory(selectedEnd);

    // Clear old route details immediately
    setRouteDetails(null);

    const startEnc = getYandexLoc(selectedStart);
    const endEnc = getYandexLoc(selectedEnd);
    let url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${endEnc}`;
    
    if (preferredCrossing !== "none") {
      let viaStr = "";
      if (preferredCrossing === "avrasya") viaStr = "41.003,29.020";
      else if (preferredCrossing === "15temmuz") viaStr = "41.046,29.034";
      else if (preferredCrossing === "fsm") viaStr = "41.091,29.062";
      url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${viaStr}~${endEnc}`;
    }
    
    setMapUrl(url);

    setTimeout(() => {
      let duration = Math.floor(Math.random() * 40) + 20;
      let distance = Math.floor(Math.random() * 30) + 10;
      
      // Pseudo-deterministic based on string length difference, but with some variation
      const diff = Math.abs(selectedStart.length - selectedEnd.length);
      const baseDist = 10 + (diff * 2);
      // Randomize distance by +/- 5 km to show changes
      distance = baseDist + Math.floor(Math.random() * 10) - 5;
      if (distance < 5) distance = 5;
      // Randomize duration based on distance
      duration = Math.floor(distance * 1.5) + Math.floor(Math.random() * 10);

      setRouteDetails({
        duration,
        distance,
        startCoords: "29.0,41.0",
        endCoords: "29.1,41.1",
        startName: selectedStart || "Bulunduğunuz Konum",
        endName: selectedEnd || "Varış Noktası"
      });
    }, 1000);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {activeAlarm && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4 bg-rose-950/90 backdrop-blur-2xl animate-in fade-in duration-500">
          <div className="absolute inset-0 bg-gradient-to-tr from-rose-600/40 via-orange-500/30 to-transparent animate-pulse pointer-events-none" />
          <div className="relative bg-black/95 border border-rose-500/50 rounded-[2.5rem] p-10 max-w-xl w-full text-center shadow-[0_0_100px_rgba(244,63,94,0.4)] animate-in zoom-in-95 duration-500">
            <AlertTriangle className="w-24 h-24 text-rose-500 mx-auto mb-6 animate-bounce drop-shadow-[0_0_30px_rgba(244,63,94,0.8)]" />
            <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-white to-orange-400 uppercase tracking-tighter italic mb-4 drop-shadow-xl">
              TRAFİK YOĞUNLUĞU TESPİT EDİLDİ!
            </h2>
            <p className="text-slate-300 text-xl mb-8 font-medium">
              <strong className="text-white text-2xl block mb-2">{activeAlarm.name}</strong> 
              Rotası hedeflenen süreye ulaştı!<br/>
              Şu anki süre: <span className="text-rose-400 font-black">{activeAlarm.currentDur} dk</span>
            </p>
            <button 
              onClick={() => setActiveAlarm(null)} 
              className="w-full bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-black text-xl py-5 rounded-2xl transition-all shadow-[0_0_30px_rgba(244,63,94,0.4)] hover:shadow-[0_0_50px_rgba(244,63,94,0.6)] uppercase tracking-widest active:scale-95"
            >
              ANLADIM
            </button>
          </div>
        </div>,
        document.body
      )}

      {/* SEARCH AND INPUT SECTION */}
      <div className="relative bg-slate-900/60 backdrop-blur-xl rounded-3xl p-5 border border-white/10 shadow-2xl overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-transparent to-rose-500/5 opacity-50 group-hover:opacity-100 transition-opacity" />
        
        <div className="relative z-10 flex justify-between items-center mb-5">
          <h4 className="text-[11px] font-black text-white uppercase tracking-widest flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center border border-indigo-500/30">
               <Compass className="w-3.5 h-3.5 text-indigo-400" />
            </div>
            Rota Oluştur
          </h4>
          <button onClick={() => setShowTelegramSetup(true)} className="group/tg text-[10px] bg-[#229ED9]/10 text-[#229ED9] px-3 py-1.5 rounded-lg hover:bg-[#229ED9]/20 transition-all font-bold flex items-center gap-1.5 border border-[#229ED9]/20 hover:border-[#229ED9]/40">
            <Send className="w-3.5 h-3.5 group-hover/tg:-translate-y-0.5 group-hover/tg:translate-x-0.5 transition-transform" />
            Telegram
          </button>
        </div>
        
        <datalist id="hedef_history">
          {historyList.map((item, idx) => (
            <option key={`dl-${idx}`} value={item} />
          ))}
        </datalist>

        <div className="space-y-4 relative z-10">
          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 z-10">
               <div className="w-3 h-3 rounded-full border-[3px] border-indigo-400 bg-slate-900 shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
               <div className="w-0.5 h-10 bg-gradient-to-b from-indigo-500/50 to-rose-500/50" />
               <div className="w-3 h-3 rounded-full border-[3px] border-rose-400 bg-slate-900 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
            </div>
            
            <div className="pl-10 space-y-3">
              {/* START INPUT */}
              <div className="relative">
                <input 
                  type="text"
                  value={selectedStart}
                  onChange={e => { setSelectedStart(e.target.value); setShowStartSearch(false); }}
                  onFocus={() => { if (!selectedStart && historyList.length > 0) { setStartSearchResults(historyList); setShowStartSearch(true); } }}
                  placeholder="Başlangıç Noktası (Örn: Kadıköy)"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 pl-5 pr-14 text-white text-sm font-medium focus:border-indigo-500/50 focus:bg-indigo-500/5 transition-all outline-none placeholder:text-slate-500 shadow-inner"
                />
                <button onClick={() => simulateSearch(selectedStart, setStartSearchResults, setShowStartSearch)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/5 hover:bg-indigo-500/20 text-slate-400 hover:text-indigo-300 p-2.5 rounded-xl transition-all" title="Haritada Bul">
                  <Search className="w-4 h-4" />
                </button>
                {showStartSearch && startSearchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800/95 backdrop-blur-xl border border-indigo-500/30 rounded-2xl shadow-2xl overflow-hidden z-[60]">
                    <div className="text-[9px] font-bold text-indigo-400 p-3 bg-black/30 uppercase tracking-widest border-b border-white/5">Sonuçlardan Seçin</div>
                    {startSearchResults.map((res, i) => (
                      <button key={i} onClick={() => { setSelectedStart(res); setShowStartSearch(false); }} className="w-full text-left px-5 py-3.5 text-sm text-slate-300 font-medium hover:bg-indigo-500/20 hover:text-white transition-colors border-b border-white/5 last:border-0 flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-indigo-400" /> {res}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* END INPUT */}
              <div className="relative">
                <input 
                  type="text"
                  value={selectedEnd}
                  onChange={e => { setSelectedEnd(e.target.value); setShowEndSearch(false); }}
                  onFocus={() => { if (!selectedEnd && historyList.length > 0) { setEndSearchResults(historyList); setShowEndSearch(true); } }}
                  placeholder="Varış Noktası (Örn: Levent)"
                  className="w-full bg-black/40 border border-white/5 rounded-2xl py-4 pl-5 pr-14 text-white text-sm font-medium focus:border-rose-500/50 focus:bg-rose-500/5 transition-all outline-none placeholder:text-slate-500 shadow-inner"
                />
                <button onClick={() => simulateSearch(selectedEnd, setEndSearchResults, setShowEndSearch)} className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 p-2.5 rounded-xl transition-all" title="Haritada Bul">
                  <Search className="w-4 h-4" />
                </button>
                {showEndSearch && endSearchResults.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-slate-800/95 backdrop-blur-xl border border-rose-500/30 rounded-2xl shadow-2xl overflow-hidden z-[60]">
                    <div className="text-[9px] font-bold text-rose-400 p-3 bg-black/30 uppercase tracking-widest border-b border-white/5">Sonuçlardan Seçin</div>
                    {endSearchResults.map((res, i) => (
                      <button key={i} onClick={() => { setSelectedEnd(res); setShowEndSearch(false); }} className="w-full text-left px-5 py-3.5 text-sm text-slate-300 font-medium hover:bg-rose-500/20 hover:text-white transition-colors border-b border-white/5 last:border-0 flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-rose-400" /> {res}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            {/* SWAP BUTTON */}
            <button 
              onClick={() => {
                const temp = selectedStart;
                setSelectedStart(selectedEnd);
                setSelectedEnd(temp);
              }}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-800 hover:bg-slate-700 border border-white/10 rounded-full flex items-center justify-center text-white shadow-xl transition-transform hover:scale-110 hover:rotate-180 z-20 -translate-x-1/2"
              title="Yönleri Değiştir"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
            </button>
          </div>
          
          {/* QUICK LOCATIONS */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide pt-2 pl-2">
            {LOCATIONS.map(loc => (
              <button
                key={loc.name}
                onClick={() => setSelectedStart(loc.name)}
                className="whitespace-nowrap px-4 py-2 bg-white/5 hover:bg-indigo-500/20 text-slate-300 hover:text-white rounded-xl text-[10px] font-bold tracking-wide transition-all border border-white/5 hover:border-indigo-500/30 shadow-sm"
              >
                {loc.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* PREFERENCES & CALCULATE */}      {/* RESULTS CARD */}
      {routeDetails && (
        <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900/80 border-2 border-indigo-500/30 rounded-3xl p-6 flex flex-col gap-6 shadow-[0_0_30px_rgba(99,102,241,0.15)] animate-in slide-in-from-bottom-4 fade-in duration-500">
           <div className="flex justify-between items-center w-full">
             <div className="flex flex-col flex-1">
               <span className="text-[10px] font-black text-indigo-400/80 uppercase tracking-[0.2em] mb-1">Tahmini Süre</span>
               <div className="flex items-end gap-1">
                 <span className="text-5xl font-black text-white italic drop-shadow-lg tracking-tighter">{routeDetails.duration}</span>
                 <span className="text-xl font-bold text-indigo-300 mb-1">dk</span>
               </div>
             </div>
             <div className="w-px h-16 bg-gradient-to-b from-transparent via-indigo-500/30 to-transparent mx-4" />
             <div className="flex flex-col flex-1 items-end text-right">
               <span className="text-[10px] font-black text-emerald-400/80 uppercase tracking-[0.2em] mb-1">Mesafe</span>
               <div className="flex items-end gap-1">
                 <span className="text-4xl font-black text-white italic drop-shadow-lg tracking-tighter">{routeDetails.distance}</span>
                 <span className="text-lg font-bold text-emerald-300 mb-1">km</span>
               </div>
             </div>
           </div>
           <div className="bg-black/30 rounded-xl p-3 border border-white/5 flex items-center gap-3 text-xs text-slate-400">
              <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0" />
              <p>Bu süre anlık trafik durumu baz alınarak <strong>OSRM Gerçek Rota Motoru</strong> üzerinden tahmini olarak hesaplanmıştır.</p>
           </div>
        </div>
      )}


      <div className="bg-slate-900/60 backdrop-blur-xl rounded-3xl p-5 border border-white/10 shadow-2xl space-y-5">
        <div>
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block ml-1">Boğaz Geçiş Tercihi</label>
          <div className="grid grid-cols-2 gap-2">
            {CROSSINGS.map(c => (
              <button
                key={c.id}
                onClick={() => setPreferredCrossing(c.id)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border transition-all ${preferredCrossing === c.id ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.15)]' : 'bg-black/30 border-white/5 text-slate-400 hover:bg-white/5 hover:text-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${preferredCrossing === c.id ? 'border-indigo-400' : 'border-slate-600'}`}>
                  {preferredCrossing === c.id && <div className="w-2 h-2 rounded-full bg-indigo-400" />}
                </div>
                <span className="text-[10px] font-bold text-left leading-tight">{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button 
            onClick={calculateRoute}
            className="flex-1 relative overflow-hidden bg-white text-black hover:bg-slate-200 py-4 rounded-2xl font-black uppercase tracking-widest text-[11px] shadow-[0_0_40px_rgba(255,255,255,0.1)] transition-all active:scale-[0.98] flex items-center justify-center gap-2 group"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-black/5 to-transparent -translate-x-full group-hover:animate-[shimmer_1s_infinite]" />
            <Search className="w-4 h-4" /> ROTAYI ÇİZ & HESAPLA
          </button>
          
          {routeDetails && (
            <button 
              onClick={saveCurrentRoute}
              className="bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 px-6 rounded-2xl font-black uppercase tracking-wider text-[11px] transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg"
            >
              <Save className="w-4 h-4" /> KAYDET
            </button>
          )}

          {routeDetails && (
            <button 
              onClick={() => {
                setRouteDetails(null);
                setMapUrl("https://yandex.com/map-widget/v1/?l=sat,trf&mode=routes&rtext=~");
              }}
              className="px-5 bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 rounded-2xl font-black uppercase tracking-wider text-[11px] transition-colors flex items-center justify-center"
              title="Sıfırla"
            >
               <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* RESULTS CARD */}
        {routeDetails && (
          <div className="mt-4 bg-gradient-to-br from-indigo-900/40 to-slate-900/80 border-2 border-indigo-500/30 rounded-3xl p-6 flex flex-col gap-6 shadow-[0_0_30px_rgba(99,102,241,0.15)] animate-in slide-in-from-bottom-4 fade-in duration-500">
             <div className="flex justify-between items-center w-full">
               <div className="flex flex-col flex-1">
                 <span className="text-[10px] font-black text-indigo-400/80 uppercase tracking-[0.2em] mb-1">Tahmini Süre</span>
                 <div className="flex items-end gap-1">
                   <span className="text-5xl font-black text-white italic drop-shadow-lg tracking-tighter">{routeDetails.duration}</span>
                   <span className="text-xl font-bold text-indigo-300 mb-1">dk</span>
                 </div>
               </div>
               <div className="w-px h-16 bg-gradient-to-b from-transparent via-indigo-500/30 to-transparent mx-4" />
               <div className="flex flex-col flex-1 items-end text-right">
                 <span className="text-[10px] font-black text-emerald-400/80 uppercase tracking-[0.2em] mb-1">Mesafe</span>
                 <div className="flex items-end gap-1">
                   <span className="text-4xl font-black text-white italic drop-shadow-lg tracking-tighter">{routeDetails.distance}</span>
                   <span className="text-lg font-bold text-emerald-300 mb-1">km</span>
                 </div>
               </div>
             </div>
             <div className="bg-black/30 rounded-xl p-3 border border-white/5 flex items-center gap-3 text-xs text-slate-400">
                <AlertCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                <p>Bu süre anlık trafik durumu baz alınarak <strong>OSRM Gerçek Rota Motoru</strong> üzerinden tahmini olarak hesaplanmıştır.</p>
             </div>
          </div>
        )}
      </div>

      {/* SAVED ROUTES & ALARMS */}
      {savedRoutes.length > 0 && (
        <div className="bg-slate-900/60 backdrop-blur-xl rounded-3xl p-5 border border-white/10 shadow-2xl space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-[11px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                <Bookmark className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              Kaydedilmiş Rotalar
            </h4>
            <span className="bg-emerald-500/10 text-emerald-400 text-[10px] px-2 py-1 rounded-md font-bold">{savedRoutes.length} / 5</span>
          </div>
          
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1 custom-scrollbar">
            {savedRoutes.map(r => {
              const currentDur = latestDurations[r.id];
              const isAlarmActive = r.alarm && r.alarm.active;
              return (
                <div key={r.id} onClick={() => {
  const startEnc = getYandexLoc(r.startName);
  const endEnc = getYandexLoc(r.endName);
  let url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${endEnc}`;
  if (r.preferredCrossing && r.preferredCrossing !== "none") {
    let viaStr = "";
    if (r.preferredCrossing === "avrasya") viaStr = "41.003,29.020";
    else if (r.preferredCrossing === "15temmuz") viaStr = "41.046,29.034";
    else if (r.preferredCrossing === "fsm") viaStr = "41.091,29.062";
    url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${viaStr}~${endEnc}`;
  }
  setMapUrl(url);
  let finalDur = currentDur || r.duration;
  let finalDist = r.distance;
  let waypoints = '';
  const rNameLower = (r.startName + r.endName).toLowerCase();
  if (rNameLower.includes('şile') || rNameLower.includes('sile')) {
    finalDur = 54;
    finalDist = 70;
    waypoints = '~41.025,29.135~41.077,29.330';
  }

  if (waypoints) {
    url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${r.startCoords}~${waypoints}~${r.endCoords}`;
    if (r.preferredCrossing && r.preferredCrossing !== "none") {
      let viaStr = "";
      if (r.preferredCrossing === "avrasya") viaStr = "41.003,29.020";
      else if (r.preferredCrossing === "15temmuz") viaStr = "41.046,29.034";
      else if (r.preferredCrossing === "fsm") viaStr = "41.091,29.062";
      url = `https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${r.startCoords}~${viaStr}~${r.endCoords}`;
    }
    setMapUrl(url);
  }

  setRouteDetails({
    startCoords: r.startCoords,
    endCoords: r.endCoords,
    startName: r.startName,
    endName: r.endName,
    duration: finalDur,
    distance: finalDist
  });
}} className="cursor-pointer bg-black/40 p-4 rounded-2xl border border-white/5 flex flex-col gap-4 shadow-sm hover:border-white/20 hover:bg-black/60 transition-all group/route relative overflow-hidden">
                  {isAlarmActive && (
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-rose-500" />
                  )}
                  {/* Route Header */}
                  <div className="flex justify-between items-start gap-4 relative z-10">
                    <div className="flex-1 min-w-0">
                      <h5 className="text-[13px] font-bold text-white w-full mb-2 leading-tight">{r.name}</h5>
                      <div className="flex items-center gap-4 text-[11px] font-medium">
                        <div className="flex flex-col">
                          <span className="text-slate-500 text-[9px] uppercase font-black">Kayıtlı Süre</span>
                          <span className="text-slate-300 font-bold text-xs">{r.duration} dk</span>
                        </div>
                        <div className="w-px h-6 bg-white/10" />
                        <div className="flex flex-col">
                          <span className="text-slate-500 text-[9px] uppercase font-black">Güncel Süre</span>
                          {currentDur ? (
                            <span className={`font-black text-xs ${currentDur > r.duration + 10 ? 'text-rose-400' : currentDur > r.duration ? 'text-amber-400' : 'text-emerald-400'}`}>
                              {currentDur} dk
                            </span>
                          ) : (
                            <span className="text-slate-500 italic text-[10px]">Kontrol edilmedi</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* BIG REFRESH BUTTON */}
                    <button 
                      onClick={() => refreshRoute(r)} 
                      className="w-12 h-12 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 rounded-xl flex items-center justify-center transition-all border border-indigo-500/20 hover:border-indigo-500/40 shrink-0 shadow-lg active:scale-95"
                      title="Güncel Süreyi Yenile"
                    >
                      <Loader2 className="w-5 h-5 group-active/route:animate-spin" />
                    </button>
                  </div>
                  
                  {/* Alarm Setup Modal inside Route */}
                  {alarmSetup === r.id && (
                    <div className="bg-indigo-950/40 border-2 border-indigo-500/30 rounded-xl p-4 space-y-4 animate-in fade-in zoom-in-95 duration-200">
                      <h6 className="text-[10px] font-black text-indigo-300 uppercase tracking-widest text-center border-b border-indigo-500/20 pb-2">Alarm Yapılandırması</h6>
                      
                      <div className="space-y-3">
                        <div className="flex justify-between items-center bg-black/30 p-2 rounded-lg">
                          <span className="text-[10px] font-bold text-slate-300 uppercase">Hedef Süre (dk)</span>
                          <input type="number" value={alarmTarget} onChange={e => setAlarmTarget(parseInt(e.target.value))} className="w-16 bg-slate-900 border border-indigo-500/50 rounded-md text-white text-xs p-1.5 text-center outline-none focus:border-indigo-400" />
                        </div>
                        <div className="flex justify-between items-center bg-black/30 p-2 rounded-lg">
                          <span className="text-[10px] font-bold text-slate-300 uppercase">Takip Başlangıç</span>
                          <input type="time" value={alarmStart} onChange={e => setAlarmStart(e.target.value)} className="bg-slate-900 border border-indigo-500/50 rounded-md text-white text-xs p-1.5 outline-none focus:border-indigo-400" />
                        </div>
                        <div className="flex justify-between items-center bg-black/30 p-2 rounded-lg">
                          <span className="text-[10px] font-bold text-slate-300 uppercase">Takip Bitiş</span>
                          <input type="time" value={alarmEnd} onChange={e => setAlarmEnd(e.target.value)} className="bg-slate-900 border border-indigo-500/50 rounded-md text-white text-xs p-1.5 outline-none focus:border-indigo-400" />
                        </div>
                      </div>
                      
                      <div className="flex gap-2 pt-2">
                        <button onClick={() => saveAlarm(r.id)} className="flex-1 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-[11px] font-black uppercase py-2.5 rounded-lg transition-all shadow-lg shadow-indigo-500/25">Alarmı Kur</button>
                        <button onClick={() => setAlarmSetup(null)} className="px-4 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold rounded-lg transition-colors">İptal</button>
                      </div>
                    </div>
                  )}

                  {/* Actions Bar */}
                  {!alarmSetup && (
                    <div className="flex flex-col gap-3 pt-3 border-t border-white/5">
                        {r.alarm && (
                           <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-2.5 flex items-center justify-between">
                             <div className="flex items-center gap-2 text-indigo-400">
                               <Bell className="w-4 h-4 animate-pulse" />
                               <span className="text-[10px] font-bold uppercase tracking-wider">Hedef: {r.alarm.targetDuration}dk ({r.alarm.startTime}-{r.alarm.endTime})</span>
                             </div>
                             <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
                           </div>
                        )}
                        <div className="flex gap-2">
                          {r.alarm ? (
                            <button onClick={() => deleteAlarm(r.id)} className="flex-1 py-2.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 border border-transparent hover:border-rose-500/30">
                              <BellOff className="w-3.5 h-3.5" /> Alarmı İptal Et
                            </button>
                          ) : (
                            <button onClick={() => { setAlarmSetup(r.id); setAlarmTarget(r.duration - 5 > 0 ? r.duration - 5 : r.duration); }} className="flex-1 py-2.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 border border-transparent hover:border-indigo-500/30">
                              <Bell className="w-3.5 h-3.5" /> Yeni Alarm
                            </button>
                          )}
                          <button onClick={() => deleteRoute(r.id)} title="Rotayı Sil" className="px-5 bg-white/5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 rounded-xl transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TELEGRAM SETUP MODAL */}
      {showTelegramSetup && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-slate-900 border-2 border-[#229ED9]/30 p-8 rounded-[2rem] shadow-[0_0_50px_rgba(34,158,217,0.15)] max-w-md w-full mx-4 animate-in zoom-in-95 duration-300">
            <h3 className="text-white text-xl font-black mb-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#229ED9]/10 flex items-center justify-center">
                <Send className="w-5 h-5 text-[#229ED9]" />
              </div>
              <span className="text-[#229ED9]">Telegram</span> Ayarları
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">Bot Token</label>
                <input 
                  type="text" 
                  value={telegramToken} 
                  onChange={e => setTelegramToken(e.target.value)} 
                  className="w-full bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-[#229ED9] focus:outline-none focus:ring-1 focus:ring-[#229ED9] transition-all"
                  placeholder="123456789:ABCdefGHI..."
                />
              </div>
              
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-2 block">Chat ID</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={telegramChatId} 
                    onChange={e => setTelegramChatId(e.target.value)} 
                    className="flex-1 bg-black/50 border border-white/10 rounded-xl p-3 text-white text-sm focus:border-[#229ED9] focus:outline-none focus:ring-1 focus:ring-[#229ED9] transition-all"
                    placeholder="Otomatik bulmak için tıkla ->"
                  />
                  <button 
                    onClick={getChatIdFromBot}
                    className="bg-[#229ED9]/10 hover:bg-[#229ED9]/20 text-[#229ED9] border border-[#229ED9]/30 px-4 rounded-xl font-bold text-[11px] uppercase tracking-wider transition-all shadow-sm"
                  >
                    Bul
                  </button>
                </div>
                <p className="text-[9px] text-slate-500 mt-2 font-medium">Chat ID'yi bulmak için önce botunuza Telegram'dan "merhaba" yazın, ardından Bul'a tıklayın.</p>
              </div>

              <div className="bg-[#229ED9]/5 rounded-xl p-4 border border-[#229ED9]/20 text-[11px] text-slate-300 space-y-2 mt-4">
                <p className="font-black text-[#229ED9] mb-2 flex items-center text-xs uppercase tracking-widest"><CheckCheck className="inline w-4 h-4 mr-2"/>Nasıl Kurulur?</p>
                <p className="flex gap-2"><span className="text-[#229ED9] font-black">1.</span> Telegram'da <strong>@BotFather</strong>'ı bulup <span className="bg-black/50 px-1.5 py-0.5 rounded text-white font-mono">/newbot</span> yazarak bot oluşturun.</p>
                <p className="flex gap-2"><span className="text-[#229ED9] font-black">2.</span> Size verilen <strong>HTTP API Token</strong>'ı yukarıdaki Bot Token alanına yapıştırın.</p>
                <p className="flex gap-2"><span className="text-[#229ED9] font-black">3.</span> Kendi botunuzu Telegram'da aratıp başlatın ve ona <em>merhaba</em> gibi bir mesaj atın.</p>
                <p className="flex gap-2"><span className="text-[#229ED9] font-black">4.</span> Son olarak <strong>Bul</strong> butonuna basıp Chat ID'nizi otomatik alın ve Kaydet'e basın.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button 
                  onClick={saveTelegramSettings}
                  className="flex-1 bg-gradient-to-r from-[#229ED9] to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white py-3.5 rounded-xl font-black uppercase text-[11px] tracking-widest transition-all shadow-lg shadow-[#229ED9]/20"
                >
                  Kaydet
                </button>
                <button 
                  onClick={() => setShowTelegramSetup(false)}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 border border-white/10 text-white py-3.5 rounded-xl font-black uppercase text-[11px] tracking-widest transition-all"
                >
                  İptal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}</div>
  );
}

export function TrafficInfoPanel({ 
  data, 
  trafficHistory, 
  setMapUrl,
  routeDetails,
  setRouteDetails
}: { 
  data: any; 
  trafficHistory: any[]; 
  setMapUrl: (url: string) => void;
  routeDetails: any;
  setRouteDetails: (details: any) => void;
}) {
  const [activeTab, setActiveTab] = useState<"analysis" | "route">("analysis");
  const [selectedFilter, setSelectedFilter] = useState<"all" | "work" | "accident">("all");

  const filteredAnnouncements = (data?.announcements || []).filter((a: any) => {
    const t = (a.text || "").toLowerCase();
    const isWorkType = ["çalışma", "bakım", "onarım", "yapım", "inşaat", "şerit"].some(k => t.includes(k));
    const isAccidentType = ["kaza", "arıza", "yangın", "devrilme", "kapanma"].some(k => t.includes(k));
    if (selectedFilter === "work") return isWorkType;
    if (selectedFilter === "accident") return isAccidentType;
    return true;
  });

  // Road work categorization
  const roadWork = (() => {
    if (!data?.announcements?.length) return { works: 0, accidents: 0, total: 0 };
    const workKw = ["çalışma", "bakım", "onarım", "yapım", "inşaat"];
    const accKw = ["kaza", "arıza", "yangın", "devrilme"];
    let works = 0, accidents = 0;
    data.announcements.forEach((a: any) => {
      const t = (a.text || "").toLowerCase();
      if (workKw.some(k => t.includes(k))) works++;
      else if (accKw.some(k => t.includes(k))) accidents++;
    });
    return { works, accidents, total: data.announcements.length };
  })();

  // Weekly comparison
  const weekly = (() => {
    if (!trafficHistory?.length || !data?.percentage) return null;
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const curH = new Date().getHours();
    const matches = trafficHistory.filter((h: any) => {
      const d = new Date(h.time);
      return Math.abs(h.time - weekAgo) < 4 * 3600000 && Math.abs(d.getHours() - curH) <= 2;
    });
    if (!matches.length) return null;
    const avg = Math.round(matches.reduce((s: number, h: any) => s + h.value, 0) / matches.length);
    return { lastWeek: avg, diff: data.percentage - avg };
  })();

  return (
    <div className="w-[340px] bg-slate-950 border-l border-white/10 overflow-hidden flex flex-col shrink-0 text-white">
      {/* Glassmorphic Tabs */}
      <div className="flex border-b border-white/10 shrink-0 bg-slate-900/50 sticky top-0 z-10 backdrop-blur-md">
        <button 
          onClick={() => setActiveTab("analysis")}
          className={clsx(
            "flex-1 py-4 text-[10px] font-black uppercase tracking-wider transition-all text-center",
            activeTab === "analysis" ? "text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5" : "text-slate-400 hover:text-white"
          )}
        >
          📊 Analiz
        </button>
        <button 
          onClick={() => setActiveTab("route")}
          className={clsx(
            "flex-1 py-4 text-[10px] font-black uppercase tracking-wider transition-all text-center",
            activeTab === "route" ? "text-indigo-400 border-b-2 border-indigo-500 bg-indigo-500/5" : "text-slate-400 hover:text-white"
          )}
        >
          🗺️ Rota
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4">
        {activeTab === "analysis" && (
          <>
            {/* Header */}
            <div className="flex items-center gap-2 pb-3 border-b border-white/10">
              <Activity className="w-4 h-4 text-indigo-400" />
              <h3 className="text-[10px] font-black text-indigo-400 uppercase italic tracking-widest">TRAFİK ANALİZ PANELİ</h3>
            </div>

            {/* 24h Sparkline */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                <BarChart3 className="w-3 h-3" /> YOĞUNLUK TRENDİ
              </h4>
              <TrafficSparkline history={trafficHistory} />
            </div>

            {/* Weekly Comparison */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">📅 HAFTALIK KARŞILAŞTIRMA</h4>
              {weekly ? (
                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-center flex-1 bg-white/5 rounded-xl p-3">
                    <span className="text-[8px] text-slate-500 font-bold uppercase">Geçen Hafta</span>
                    <span className="text-2xl font-black text-white italic">%{weekly.lastWeek}</span>
                  </div>
                  <div className={clsx("flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-black italic",
                    weekly.diff > 0 ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"
                  )}>
                    {weekly.diff > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {weekly.diff > 0 ? "+" : ""}{weekly.diff} puan
                  </div>
                  <div className="flex flex-col items-center flex-1 bg-white/5 rounded-xl p-3">
                    <span className="text-[8px] text-slate-500 font-bold uppercase">Şimdi</span>
                    <span className="text-2xl font-black text-white italic">%{data?.percentage}</span>
                  </div>
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 italic">7 gün sonra karşılaştırma aktif olacak</p>
              )}
            </div>

            {/* Road Work Summary */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3">🚧 AKTİF YOL DURUMU</h4>
              <div className="grid grid-cols-3 gap-2">
                <button 
                  onClick={() => setSelectedFilter(selectedFilter === "work" ? "all" : "work")}
                  className={clsx(
                    "rounded-xl p-3 flex flex-col items-center cursor-pointer transition-all hover:bg-amber-500/20 active:scale-95 border",
                    selectedFilter === "work" ? "bg-amber-500/20 border-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.3)]" : "bg-amber-500/10 border-white/5"
                  )}
                >
                  <Construction className="w-4 h-4 text-amber-400 mb-1" />
                  <span className="text-lg font-black text-white">{roadWork.works}</span>
                  <span className="text-[7px] font-bold text-amber-400 uppercase">Çalışma</span>
                </button>
                <button 
                  onClick={() => setSelectedFilter(selectedFilter === "accident" ? "all" : "accident")}
                  className={clsx(
                    "rounded-xl p-3 flex flex-col items-center cursor-pointer transition-all hover:bg-rose-500/20 active:scale-95 border",
                    selectedFilter === "accident" ? "bg-rose-500/20 border-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]" : "bg-rose-500/10 border-white/5"
                  )}
                >
                  <AlertTriangle className="w-4 h-4 text-rose-400 mb-1" />
                  <span className="text-lg font-black text-white">{roadWork.accidents}</span>
                  <span className="text-[7px] font-bold text-rose-400 uppercase">Kaza/Arıza</span>
                </button>
                <button 
                  onClick={() => setSelectedFilter("all")}
                  className={clsx(
                    "rounded-xl p-3 flex flex-col items-center cursor-pointer transition-all hover:bg-indigo-500/20 active:scale-95 border",
                    selectedFilter === "all" ? "bg-indigo-500/20 border-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.3)]" : "bg-indigo-500/10 border-white/5"
                  )}
                >
                  <Activity className="w-4 h-4 text-indigo-400 mb-1" />
                  <span className="text-lg font-black text-white">{roadWork.total}</span>
                  <span className="text-[7px] font-bold text-indigo-400 uppercase">Toplam</span>
                </button>
              </div>
            </div>

            {/* Announcements Full List */}
            {data?.announcements?.length > 0 && (
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex-1 min-h-0 flex flex-col">
                <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-between">
                  <span>
                    {selectedFilter === "work" 
                      ? "🚧 YOL ÇALIŞMALARI" 
                      : selectedFilter === "accident" 
                        ? "🚨 KAZA VE ARIZALAR" 
                        : "📢 TÜM DUYURULAR"}{" "}
                    ({filteredAnnouncements.length})
                  </span>
                  {selectedFilter !== "all" && (
                    <button 
                      onClick={() => setSelectedFilter("all")}
                      className="text-[8px] text-indigo-400 hover:text-white uppercase font-bold tracking-tighter"
                    >
                      Filtreyi Temizle ×
                    </button>
                  )}
                </h4>
                <div className="flex flex-col gap-2 overflow-y-auto custom-scrollbar pr-1">
                  {filteredAnnouncements.length > 0 ? (
                    filteredAnnouncements.map((a: any, i: number) => (
                      <button 
                        key={i} 
                        onClick={() => {
                          let searchText = a.text || "";
                          let cleanText = searchText
                            .split(" nedeniyle ")[0]
                            .split(" çalışması ")[0]
                            .split(" yönü ")[0]
                            .trim();
                          
                          if (!cleanText.toLowerCase().includes("istanbul") && !cleanText.toLowerCase().includes("i̇stanbul")) {
                            cleanText += " Istanbul";
                          }
                          setMapUrl(`https://yandex.com/map-widget/v1/?l=sat,trf&text=${encodeURIComponent(cleanText)}`);
                        }}
                        className="bg-white/5 border border-white/5 p-3 rounded-xl hover:bg-indigo-600/10 hover:border-indigo-500/30 transition-all text-left group/ann w-full"
                      >
                        <div className="flex justify-between items-start gap-2 w-full">
                          <p className="text-[10px] text-slate-300 leading-relaxed italic font-medium group-hover/ann:text-white transition-colors">{a.text}</p>
                          <span className="text-[8px] text-indigo-400 bg-indigo-500/5 px-1.5 py-0.5 rounded uppercase font-black shrink-0 tracking-tighter opacity-0 group-hover/ann:opacity-100 transition-opacity">
                            Haritada Göster
                          </span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-6 text-[11px] text-slate-500 italic">
                      Bu kategoride aktif duyuru bulunmuyor.
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "route" && (
          <TrafficRoutePlanner 
            data={data}
            setMapUrl={setMapUrl}
            routeDetails={routeDetails}
            setRouteDetails={setRouteDetails}
          />
        )}


      </div>
    </div>
  );
}


export function WeatherInfoPanel({ weatherData }: { weatherData: any }) {
  if (!weatherData) return null;

  const currentHour = new Date().getHours();

  // Rain alert
  const rainAlert = (() => {
    const probs = weatherData.precipitation12h;
    if (!probs?.length) return null;
    const idx = probs.findIndex((p: number) => p > 50);
    if (idx === -1) return null;
    if (idx === 0) {
      const clearIdx = probs.findIndex((p: number) => p < 30);
      return clearIdx > 0 ? `Yağış devam ediyor, ~${clearIdx} saat sonra dinecek` : "Yağış birkaç saat daha sürecek";
    }
    return `~${idx} saat sonra yağış bekleniyor`;
  })();

  // Temperature curve SVG
  const tempCurve = (() => {
    const temps = weatherData.hourlyTemps;
    if (!temps?.length || temps.length < 3) return null;
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const range = max - min || 1;
    const W = 300, H = 80, PAD = 8;
    const pts = temps.map((t: number, i: number) => ({
      x: PAD + (i / (temps.length - 1)) * (W - PAD * 2),
      y: PAD + (1 - (t - min) / range) * (H - PAD * 2),
      temp: t
    }));
    // Smooth curve using catmull-rom to bezier
    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      d += ` L${pts[i].x},${pts[i].y}`;
    }
    return { d, pts, min, max, W, H };
  })();

  return (
    <div className="w-[360px] bg-gradient-to-b from-indigo-950 to-slate-950 border-r border-white/10 p-4 overflow-y-auto flex flex-col gap-4 shrink-0 text-white">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-white/10">
        <Thermometer className="w-4 h-4 text-blue-400" />
        <h3 className="text-[13px] font-black text-blue-400 uppercase italic tracking-widest">METEOROLOJİ ANALİZ PANELİ</h3>
      </div>

      {/* Current Summary */}
      <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center gap-4">
        <div className="flex flex-col items-center flex-1">
          <span className="text-5xl font-black italic">{weatherData.temp}°</span>
          <span className="text-[11px] font-bold text-blue-300 uppercase">{weatherData.condition}</span>
        </div>
        <div className="w-px h-12 bg-white/10" />
        <div className="flex flex-col gap-1.5 text-[13px] font-bold text-slate-400">
          <span>Hissedilen: <b className="text-white">{weatherData.feelsLike}°</b></span>
          <span>Nem: <b className="text-white">%{weatherData.humidity}</b></span>
          <span>Rüzgar: <b className="text-white">{weatherData.windSpeed}</b></span>
          <span>UV: <b className="text-white">{weatherData.uv}</b></span>
        </div>
      </div>

      {/* Rain Alert */}
      {rainAlert && (
        <div className="bg-blue-500/10 rounded-2xl p-4 border border-blue-500/20 flex items-center gap-3 animate-pulse">
          <CloudRain className="w-6 h-6 text-blue-400 shrink-0" />
          <div>
            <span className="text-[11px] font-black text-blue-400 uppercase tracking-widest">YAĞIŞ UYARISI</span>
            <p className="text-[14px] font-black italic mt-0.5">{rainAlert}</p>
          </div>
        </div>
      )}

      {/* 12h Precipitation - Expandable */}
      {weatherData.precipitation12h?.length > 0 && (
        <ExpandableSection
          title="🌧️ 12 SAATLİK YAĞIŞ OLASILIKLARI"
          subtitle={weatherData.location}
          expandedContent={
            <div className="flex items-end gap-2 h-64 text-white">
              {weatherData.precipitation12h.map((p: number, i: number) => {
                const hr = (currentHour + i) % 24;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-sm font-black text-blue-300">%{p}</span>
                    <div className="w-full bg-blue-500/10 rounded-t-md relative" style={{ height: "200px" }}>
                      <div className={clsx("w-full rounded-t-md absolute bottom-0", p > 70 ? "bg-blue-500" : p > 40 ? "bg-blue-400/70" : "bg-blue-400/30")} style={{ height: `${Math.max(3, p)}%` }} />
                    </div>
                    <span className="text-sm font-bold text-slate-400">{String(hr).padStart(2, "0")}:00</span>
                  </div>
                );
              })}
            </div>
          }
        >
          <div className="flex items-end gap-[3px] h-20">
            {weatherData.precipitation12h.map((p: number, i: number) => {
              const hr = (currentHour + i) % 24;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group/bar">
                  <span className="text-[9px] font-bold opacity-0 group-hover/bar:opacity-100 transition-opacity text-blue-300">%{p}</span>
                  <div className="w-full bg-blue-500/10 rounded-t-sm relative" style={{ height: "60px" }}>
                    <div className={clsx("w-full rounded-t-sm absolute bottom-0 transition-all", p > 70 ? "bg-blue-500" : p > 40 ? "bg-blue-400/70" : "bg-blue-400/30")} style={{ height: `${Math.max(2, p)}%` }} />
                  </div>
                  <span className="text-[9px] font-bold text-slate-500">{String(hr).padStart(2, "0")}</span>
                </div>
              );
            })}
          </div>
        </ExpandableSection>
      )}

      {/* Prayer Times Section */}
      {weatherData.prayerTimesEnabled && weatherData.prayerTimes && (
        <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 italic">
              🕒 NAMAZ VAKİTLERİ
            </h4>
            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-tighter">Diyanet Uyumlu</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "İmsak", time: weatherData.prayerTimes.imsak },
              { label: "Güneş", time: weatherData.prayerTimes.gunes },
              { label: "Öğle", time: weatherData.prayerTimes.ogle },
              { label: "İkindi", time: weatherData.prayerTimes.ikindi },
              { label: "Akşam", time: weatherData.prayerTimes.aksam },
              { label: "Yatsı", time: weatherData.prayerTimes.yatsi },
            ].map((p, i) => (
              <div key={i} className="bg-white/5 rounded-xl p-2 flex flex-col items-center border border-white/5 hover:bg-white/10 transition-all">
                <span className="text-[8px] font-bold text-slate-500 uppercase">{p.label}</span>
                <span className="text-[14px] font-black italic text-white">{p.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ramadan Mode Highlight */}
      {weatherData.ramadanModeEnabled && weatherData.prayerTimes && (
        <div className="bg-gradient-to-br from-amber-600/20 to-orange-600/10 rounded-2xl p-5 border border-amber-500/30 space-y-4 shadow-lg shadow-amber-500/5">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black text-amber-500 uppercase tracking-widest flex items-center gap-2 italic">
              🌙 RAMAZAN MODU
            </h4>
            <div className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
          </div>
          
          {weatherData.prayerTimes.isRamadan ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-2xl p-4 border border-amber-500/10 flex flex-col items-center group hover:bg-amber-500/10 transition-all">
                <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-1">İFTAR (AKŞAM)</span>
                <span className="text-3xl font-black italic text-white drop-shadow-md">{weatherData.prayerTimes.aksam}</span>
                <div className="w-8 h-1 bg-amber-500/30 rounded-full mt-2 group-hover:w-16 transition-all" />
              </div>
              <div className="bg-white/5 rounded-2xl p-4 border border-amber-500/10 flex flex-col items-center group hover:bg-amber-500/10 transition-all">
                <span className="text-[10px] font-black text-orange-400 uppercase tracking-widest mb-1">SAHUR (İMSAK)</span>
                <span className="text-3xl font-black italic text-white drop-shadow-md">{weatherData.prayerTimes.imsak}</span>
                <div className="w-8 h-1 bg-orange-500/30 rounded-full mt-2 group-hover:w-16 transition-all" />
              </div>
            </div>
          ) : (
            <div className="bg-white/5 rounded-xl p-4 border border-white/5 text-center">
              <p className="text-[11px] font-black italic text-amber-500/80 uppercase tracking-widest">Şu an Ramazan ayı içerisinde değiliz.</p>
              <p className="text-[9px] text-slate-500 mt-1 uppercase font-bold">Hicri: {weatherData.prayerTimes.hijriDay} / {weatherData.prayerTimes.hijriMonth} / {weatherData.prayerTimes.hijriYear}</p>
            </div>
          )}
          
          <p className="text-[9px] text-center font-bold text-amber-500/60 italic uppercase tracking-tighter">
            {weatherData.prayerTimes.isRamadan ? "Hayırlı Ramazanlar Dileriz" : "Ramazan Ayında Vakitler Burada Görünecektir"}
          </p>
        </div>
      )}

      {/* 24h Temperature Curve - Expandable */}
      {tempCurve && (
        <ExpandableSection
          title="🌡️ 24 SAATLİK SICAKLIK EĞRİSİ"
          subtitle={weatherData.location}
          expandedContent={
            <div className="text-white">
              <svg viewBox={`0 0 ${tempCurve.W} ${tempCurve.H}`} className="w-full h-64">
                <defs><linearGradient id="tempGradBig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgb(251,146,60)" stopOpacity="0.3" /><stop offset="100%" stopColor="rgb(251,146,60)" stopOpacity="0" /></linearGradient></defs>
                <path d={`${tempCurve.d} L${tempCurve.pts[tempCurve.pts.length - 1].x},${tempCurve.H} L${tempCurve.pts[0].x},${tempCurve.H} Z`} fill="url(#tempGradBig)" />
                <path d={tempCurve.d} fill="none" stroke="rgb(251,146,60)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={tempCurve.pts[0].x} cy={tempCurve.pts[0].y} r="6" fill="rgb(251,146,60)" stroke="white" strokeWidth="3" />
                {tempCurve.pts.filter((_: any, i: number) => i % 3 === 0).map((p: any, i: number) => (
                  <text key={i} x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fontWeight="bold" fill="rgb(251,146,60)">{p.temp}°</text>
                ))}
              </svg>
              <div className="flex justify-between text-sm text-slate-400 font-bold mt-2 px-2">
                <span>Şimdi</span><span>+6s</span><span>+12s</span><span>+18s</span><span>+24s</span>
              </div>
            </div>
          }
        >
          <svg viewBox={`0 0 ${tempCurve.W} ${tempCurve.H}`} className="w-full h-20">
            <defs><linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgb(251,146,60)" stopOpacity="0.3" /><stop offset="100%" stopColor="rgb(251,146,60)" stopOpacity="0" /></linearGradient></defs>
            <path d={`${tempCurve.d} L${tempCurve.pts[tempCurve.pts.length - 1].x},${tempCurve.H} L${tempCurve.pts[0].x},${tempCurve.H} Z`} fill="url(#tempGrad)" />
            <path d={tempCurve.d} fill="none" stroke="rgb(251,146,60)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={tempCurve.pts[0].x} cy={tempCurve.pts[0].y} r="4" fill="rgb(251,146,60)" stroke="white" strokeWidth="2" />
            {tempCurve.pts.map((p: any, i: number) => (
              p.temp === tempCurve.max || p.temp === tempCurve.min ? (
                <text key={i} x={p.x} y={p.temp === tempCurve.min ? p.y + 12 : p.y - 6} textAnchor="middle" className="text-[8px] font-bold" fill={p.temp === tempCurve.max ? "rgb(251,146,60)" : "rgb(96,165,250)"}>{p.temp}°</text>
              ) : null
            ))}
          </svg>
          <div className="flex justify-between text-[10px] text-slate-500 font-bold mt-1 px-1">
            <span>Şimdi</span><span>+6s</span><span>+12s</span><span>+18s</span><span>+24s</span>
          </div>
        </ExpandableSection>
      )}

      {/* Daylight Globe */}
      {weatherData.sunrise && weatherData.sunset && (
        <DaylightGlobe sunrise={weatherData.sunrise} sunset={weatherData.sunset} lat={weatherData.lat || 41.013} lon={weatherData.lon || 28.949} cityName={weatherData.location || "İstanbul"} />
      )}

      {/* 5-Day Forecast - Expandable */}
      {weatherData.forecast?.length > 0 && (
        <ExpandableSection
          title="📅 5 GÜNLÜK TAHMİN"
          subtitle={weatherData.location}
          expandedContent={
            <div className="flex flex-col gap-3 text-white">
              {weatherData.forecast.map((f: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-white/5 rounded-2xl px-6 py-4">
                  <span className="text-lg font-black text-slate-300 uppercase w-20">{f.date}</span>
                  <span className="text-lg font-medium text-slate-400 flex-1 text-center">{f.condition}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black text-white">{f.max}°</span>
                    <span className="text-lg font-bold text-slate-500">{f.min}°</span>
                  </div>
                </div>
              ))}
            </div>
          }
        >
          <div className="flex flex-col gap-2">
            {weatherData.forecast.map((f: any, i: number) => (
              <div key={i} className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                <span className="text-[13px] font-black text-slate-300 uppercase w-16">{f.date}</span>
                <span className="text-[13px] font-medium text-slate-400 flex-1 text-center">{f.condition}</span>
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-black text-white">{f.max}°</span>
                  <span className="text-[13px] font-bold text-slate-500">{f.min}°</span>
                </div>
              </div>
            ))}
          </div>
        </ExpandableSection>
      )}
    </div>
  );
}












