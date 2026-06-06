"use client";
import { useSession } from "next-auth/react";
import { Bell, BellOff, Volume2, VolumeX, Trash2, Plus, Play, CheckCheck, AlertCircle } from "lucide-react";

import { useState, useEffect, useRef } from "react";
import { CloudRain, Sunrise, Sunset, Thermometer, TrendingUp, TrendingDown, Construction, AlertTriangle, Activity, BarChart3, X, Maximize2, MapPin, Navigation, Compass, Search, Loader2, ArrowRight, Leaf, Car, Users } from "lucide-react";
import { clsx } from "clsx";
import { createPortal } from "react-dom";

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
  const lastX = PAD + ((values.length - 1) / (values.length - 1)) * (W - PAD * 2);
  const lastY = PAD + (1 - (lastVal - min) / range) * (H - PAD * 2);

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
  const [startQuery, setStartQuery] = useState("");
  const [endQuery, setEndQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [startSuggestions, setStartSuggestions] = useState<any[]>([]);
  const [endSuggestions, setEndSuggestions] = useState<any[]>([]);
  const [selectedStart, setSelectedStart] = useState<any>(null);
  const [selectedEnd, setSelectedEnd] = useState<any>(null);
  const [preferredCrossing, setPreferredCrossing] = useState<"none" | "avrasya" | "15temmuz" | "fsm">("none");

  // Auto-populate starting location with default preferences from widget settings
  useEffect(() => {
    if (data?.prefs?.location && !selectedStart) {
      setSelectedStart({
        lat: data.prefs.lat,
        lon: data.prefs.lon,
        name: data.prefs.location.split(',')[0].trim()
      });
      setStartQuery(data.prefs.location);
    }
  }, [data, selectedStart]);

  const searchLocation = async (query: string, type: 'start' | 'end') => {
    if (!query) return;
    setLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=tr`);
      const data = await res.json();
      if (type === 'start') {
        setStartSuggestions(data || []);
      } else {
        setEndSuggestions(data || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (loc: any, type: 'start' | 'end') => {
    const name = loc.display_name.split(',')[0];
    if (type === 'start') {
      setSelectedStart({ lat: loc.lat, lon: loc.lon, name });
      setStartQuery(loc.display_name);
      setStartSuggestions([]);
    } else {
      setSelectedEnd({ lat: loc.lat, lon: loc.lon, name });
      setEndQuery(loc.display_name);
      setEndSuggestions([]);
    }
  };

  const calculateRoute = async () => {
    if (!selectedStart || !selectedEnd) return;
    const lat1 = parseFloat(selectedStart.lat);
    const lon1 = parseFloat(selectedStart.lon);
    const lat2 = parseFloat(selectedEnd.lat);
    const lon2 = parseFloat(selectedEnd.lon);

    setLoading(true);
    const trafficPercentage = data?.percentage || 35;
    const announcements = data?.announcements || [];

    // Bosphorus contour longitude calculation function based on latitude
    const getBosphorusLongitude = (lat: number): number => {
      if (lat <= 41.046) {
        return 29.020 + 0.325 * (lat - 41.003);
      } else if (lat <= 41.091) {
        return 29.034 + 0.622 * (lat - 41.046);
      } else {
        return 29.062 + 0.432 * (lat - 41.091);
      }
    };

    // Parse real İBB live announcements to extract active incidents
    const activeIncidents: { lat: number; lon: number; type: string; desc: string }[] = [];
    const LOCATIONS_DB = [
      { keywords: ["fsm", "fatih sultan", "mehmet"], lat: 41.091, lon: 29.062 },
      { keywords: ["15 temmuz", "boğaziçi", "şehitler", "boğaz köpr"], lat: 41.046, lon: 29.034 },
      { keywords: ["avrasya"], lat: 41.003, lon: 29.020 },
      { keywords: ["haliç", "halic"], lat: 41.050, lon: 28.941 },
      { keywords: ["mahmutbey"], lat: 41.057, lon: 28.810 },
      { keywords: ["zincirlikuyu", "mecidiyeköy"], lat: 41.067, lon: 29.010 },
      { keywords: ["kadıköy", "kadikoy", "uzunçayır", "söğütlüçeşme"], lat: 40.998, lon: 29.052 },
      { keywords: ["ortaköy", "ortakoy"], lat: 41.048, lon: 29.022 },
      { keywords: ["tuzla"], lat: 40.835, lon: 29.300 },
      { keywords: ["kozyatağı", "kozyatagi", "bostancı"], lat: 40.975, lon: 29.095 },
      { keywords: ["harem", "üsküdar"], lat: 41.010, lon: 29.015 }
    ];

    for (const ann of announcements) {
      const desc = (ann.text || ann.Description || "").toLowerCase();
      const type = (ann.type || ann.Type || "Duyuru");
      
      for (const loc of LOCATIONS_DB) {
        if (loc.keywords.some(kw => desc.includes(kw))) {
          activeIncidents.push({
            lat: loc.lat,
            lon: loc.lon,
            type,
            desc: ann.text || ann.Description
          });
        }
      }
    }

    // Helper function to fetch OSRM route and calculate duration with simulated traffic
    const fetchRoute = async (via: string) => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${via}${lon2},${lat2}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        if (res.ok) {
          const routeData = await res.json();
          if (routeData.routes && routeData.routes.length > 0) {
            const route = routeData.routes[0];
            const coords = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);
            const dist = route.distance / 1000;
            
            // Calculate exact traffic segment distribution based on spatial bottlenecks and live incidents
            let countBlue = 0;
            let countOrange = 0;
            let countRed = 0;
            let countPurple = 0;
            let countPink = 0;
            const segmentSize = 6;

            for (let i = 0; i < coords.length - 1; i += segmentSize - 1) {
              const chunk = coords.slice(i, i + segmentSize);
              if (chunk.length < 2) continue;
              const midPoint = chunk[Math.floor(chunk.length / 2)];
              const lat = midPoint[0];
              const lon = midPoint[1];
              
              let matchedIncident: any = null;
              for (const inc of activeIncidents) {
                const distToInc = Math.sqrt(Math.pow(lat - inc.lat, 2) + Math.pow(lon - inc.lon, 2));
                if (distToInc < 0.018) {
                  matchedIncident = inc;
                  break;
                }
              }
              
              if (matchedIncident) {
                const type = matchedIncident.type.toLowerCase();
                const desc = matchedIncident.desc.toLowerCase();
                if (type.includes("çalışma") || type.includes("bakım") || desc.includes("çalışma") || desc.includes("şerit daralt")) {
                  countPurple++;
                } else if (type.includes("kaza") || desc.includes("kaza") || desc.includes("hasarlı")) {
                  countPink++;
                } else {
                  countRed++;
                }
              } else {
                const HOTSPOTS = [
                  { lat: 41.091, lon: 29.062, weight: 1.2 }, // FSM
                  { lat: 41.046, lon: 29.034, weight: 1.3 }, // 15 Temmuz
                  { lat: 41.003, lon: 29.020, weight: 1.1 }, // Avrasya
                  { lat: 41.050, lon: 28.941, weight: 1.2 }, // Haliç
                  { lat: 41.057, lon: 28.810, weight: 1.1 }, // Mahmutbey
                  { lat: 41.067, lon: 29.010, weight: 1.3 }, // Zincirlikuyu
                  { lat: 40.998, lon: 29.052, weight: 1.2 }, // Kadıköy/Uzunçayır
                  { lat: 41.048, lon: 29.022, weight: 1.0 }, // Ortaköy
                  { lat: 40.975, lon: 29.095, weight: 1.1 }, // Kozyatağı
                  { lat: 41.010, lon: 29.015, weight: 1.0 }  // Harem
                ];

                let minDistance = 999;
                let closestHotspot = HOTSPOTS[0];

                for (const hot of HOTSPOTS) {
                  const dist = Math.sqrt(Math.pow((lat - hot.lat) * 111, 2) + Math.pow((lon - hot.lon) * 85, 2));
                  if (dist < minDistance) {
                    minDistance = dist;
                    closestHotspot = hot;
                  }
                }

                const impactRadius = 2.5 * (trafficPercentage / 35) * closestHotspot.weight;
                const outerRadius = 5.0 * (trafficPercentage / 35) * closestHotspot.weight;

                if (minDistance <= impactRadius) {
                  countRed++;
                } else if (minDistance <= outerRadius) {
                  countOrange++;
                } else {
                  countBlue++;
                }
              }
            }
            
            const totalSegs = countBlue + countOrange + countRed + countPurple + countPink || 1;
            const bluePct = (countBlue / totalSegs) * 100;
            const orangePct = (countOrange / totalSegs) * 100;
            const redPct = (countRed / totalSegs) * 100;
            const purplePct = (countPurple / totalSegs) * 100;
            const pinkPct = (countPink / totalSegs) * 100;

            // Calculate duration multiplier based on traffic density
            // Work (purple) adds 0.6x delay, Accident (pink) adds 1.5x delay, Red adds 1.2x delay, Orange adds 0.3x delay
            const delayMultiplier = 1.0 
              + (redPct / 100) * 1.2 
              + (orangePct / 100) * 0.3 
              + (purplePct / 100) * 0.6 
              + (pinkPct / 100) * 1.5;

            const baseDuration = route.duration / 60;
            const finalDuration = Math.round(baseDuration * delayMultiplier);
            
            return {
              coordinates: coords,
              distance: dist,
              duration: finalDuration,
              bluePct: Math.round(bluePct),
              orangePct: Math.round(orangePct),
              redPct: Math.round(redPct),
              purplePct: Math.round(purplePct),
              pinkPct: Math.round(pinkPct)
            };
          }
        }
      } catch (err) {
        console.warn("OSRM fetch failed:", err);
      }
      return null;
    };

    let chosenRoute: any = null;

    if (preferredCrossing === "none") {
      const side1 = lon1 >= getBosphorusLongitude(lat1);
      const side2 = lon2 >= getBosphorusLongitude(lat2);
      const crossesSides = (side1 !== side2);

      if (crossesSides) {
        // Fetch all three options in parallel to find the one with the shortest traffic duration
        const [rAvrasya, r15Temmuz, rFSM] = await Promise.all([
          fetchRoute("29.020,41.003;"), // Avrasya Tunnel
          fetchRoute("29.034,41.046;"), // 15 Temmuz Bridge
          fetchRoute("29.062,41.091;")  // FSM Bridge
        ]);
        
        const validRoutes = [rAvrasya, r15Temmuz, rFSM].filter(Boolean);
        if (validRoutes.length > 0) {
          validRoutes.sort((a: any, b: any) => a.duration - b.duration);
          chosenRoute = validRoutes[0];
        }
      }
    }

    if (!chosenRoute) {
      // Fetch specifically selected crossing or direct route if they are on same side
      let viaStr = "";
      if (preferredCrossing === "avrasya") viaStr = "29.020,41.003;";
      else if (preferredCrossing === "15temmuz") viaStr = "29.034,41.046;";
      else if (preferredCrossing === "fsm") viaStr = "29.062,41.091;";
      
      chosenRoute = await fetchRoute(viaStr);
    }

    let coordinates: [number, number][] = [];
    let distance = 0;
    let duration = 0;

    if (!chosenRoute) {
      // Fallback
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      distance = R * c * 1.25;

      const baseSpeed = 65;
      const speed = Math.max(12, baseSpeed * (1 - (trafficPercentage / 130)));
      duration = Math.round((distance / speed) * 60);
      coordinates = [[lat1, lon1], [lat2, lon2]];
    } else {
      coordinates = chosenRoute.coordinates;
      distance = chosenRoute.distance;
      duration = chosenRoute.duration;
    }

    const fuelCost = Math.round(distance * 0.08 * 44.5);
    const co2 = parseFloat((distance * 0.12).toFixed(1));

    // Dynamic Bosphorus crossing detection directly from calculated coordinates
    let crossesBosphorus = false;
    let crossingLat = (lat1 + lat2) / 2;

    if (coordinates && coordinates.length > 2) {
      for (let i = 0; i < coordinates.length - 1; i++) {
        const pA = coordinates[i];
        const pB = coordinates[i+1];
        const sideA = pA[1] >= getBosphorusLongitude(pA[0]);
        const sideB = pB[1] >= getBosphorusLongitude(pB[0]);
        if (sideA !== sideB) {
          crossesBosphorus = true;
          crossingLat = pA[0];
          break;
        }
      }
    } else {
      const side1 = lon1 >= getBosphorusLongitude(lat1);
      const side2 = lon2 >= getBosphorusLongitude(lat2);
      crossesBosphorus = (side1 !== side2);
    }

    let tollName = "";
    let tollCost = 0;

    if (crossesBosphorus) {
      if (preferredCrossing === "avrasya") {
        tollName = "Avrasya Tüneli";
        tollCost = 142;
      } else if (preferredCrossing === "15temmuz") {
        tollName = "15 Temmuz Şehitler Köprüsü";
        tollCost = 24;
      } else if (preferredCrossing === "fsm") {
        tollName = "Fatih Sultan Mehmet Köprüsü";
        tollCost = 24;
      } else {
        // Otomatik (none) selection - use geographic coordinates
        if (crossingLat < 41.02) {
          tollName = "Avrasya Tüneli";
          tollCost = 142;
        } else if (crossingLat < 41.07) {
          tollName = "15 Temmuz Şehitler Köprüsü";
          tollCost = 24;
        } else if (crossingLat < 41.15) {
          tollName = "Fatih Sultan Mehmet Köprüsü";
          tollCost = 24;
        } else {
          tollName = "Yavuz Sultan Selim Köprüsü";
          tollCost = 49;
        }
      }
    }

    setRouteDetails({
      distance: parseFloat(distance.toFixed(1)),
      duration,
      fuelCost,
      tollCost,
      tollName,
      co2,
      startName: selectedStart.name,
      endName: selectedEnd.name,
      coordinates,
      bluePct: chosenRoute ? chosenRoute.bluePct : 60,
      orangePct: chosenRoute ? chosenRoute.orangePct : 30,
      redPct: chosenRoute ? chosenRoute.redPct : 10,
      purplePct: chosenRoute ? chosenRoute.purplePct : 0,
      pinkPct: chosenRoute ? chosenRoute.pinkPct : 0
    });

    setMapUrl(`leaflet-route://${lat1},${lon1}~${lat2},${lon2}`);
    setLoading(false);
  };

  const resetRoute = () => {
    setStartQuery("");
    setEndQuery("");
    setSelectedStart(null);
    setSelectedEnd(null);
    setRouteDetails(null);
    setMapUrl("");
    setPreferredCrossing("none");
  };

  return (
    <div className="space-y-4">
      <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-4">
        <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2 italic">
          <Compass className="w-4 h-4 text-indigo-400" /> Rota Hesaplayıcı
        </h4>

        {/* Start Location Input */}
        <div className="space-y-1 relative">
          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Mevcut Lokasyon (Başlangıç)</label>
          <div className="relative">
            <input 
              type="text" 
              value={startQuery}
              onChange={(e) => setStartQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchLocation(startQuery, 'start')}
              placeholder="Başlangıç noktası arayın..."
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-[11px] text-white focus:outline-none focus:border-indigo-500"
            />
            <button 
              onClick={() => searchLocation(startQuery, 'start')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>
          {startSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-50 max-h-40 overflow-y-auto">
              {startSuggestions.map((loc, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleSelect(loc, 'start')}
                  className="w-full text-left px-3 py-2 text-[10px] hover:bg-white/10 text-slate-300 border-b border-white/5 last:border-0 truncate"
                >
                  {loc.display_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Destination Input */}
        <div className="space-y-1 relative">
          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Gideceğiniz Yer (Hedef)</label>
          <div className="relative">
            <input 
              type="text" 
              value={endQuery}
              onChange={(e) => setEndQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchLocation(endQuery, 'end')}
              placeholder="Gitmek istediğiniz yeri arayın..."
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3 py-2 text-[11px] text-white focus:outline-none focus:border-indigo-500"
            />
            <button 
              onClick={() => searchLocation(endQuery, 'end')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </div>
          {endSuggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-900 border border-white/10 rounded-xl shadow-2xl z-50 max-h-40 overflow-y-auto">
              {endSuggestions.map((loc, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleSelect(loc, 'end')}
                  className="w-full text-left px-3 py-2 text-[10px] hover:bg-white/10 text-slate-300 border-b border-white/5 last:border-0 truncate"
                >
                  {loc.display_name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bosphorus Crossing Preference Selector */}
        <div className="space-y-1">
          <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Boğaz Geçiş Tercihi</label>
          <div className="grid grid-cols-4 gap-1">
            {[
              { id: "none", label: "Otomatik" },
              { id: "avrasya", label: "Avrasya" },
              { id: "15temmuz", label: "15 Temmuz" },
              { id: "fsm", label: "FSM" }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPreferredCrossing(opt.id as any)}
                className={clsx(
                  "py-1 px-1.5 rounded-lg text-[8px] font-black uppercase tracking-wider transition-all border text-center truncate",
                  preferredCrossing === opt.id 
                    ? "bg-indigo-600 border-indigo-400 text-white shadow-lg shadow-indigo-600/20"
                    : "bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:border-white/20"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 pt-2">
          <button 
            disabled={loading || !selectedStart || !selectedEnd}
            onClick={calculateRoute}
            className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl text-[10px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2"
          >
            {loading && <Loader2 className="w-3 h-3 animate-spin" />}
            Rotayı Çiz & Hesapla
          </button>
          {routeDetails && (
            <button 
              onClick={resetRoute}
              className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all"
            >
              Sıfırla
            </button>
          )}
        </div>
      </div>

      {routeDetails && (
        <div className="bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-indigo-500/20 rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">ROTA BİLGİLERİ</span>
            <span className="text-[9px] font-bold text-slate-400 uppercase">Özet Rapor</span>
          </div>

          <div className="flex justify-between items-center">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Süre:</span>
            <span className="text-2xl font-black text-emerald-400 italic font-mono">{routeDetails.duration} dk</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/5 p-2 rounded-xl border border-white/5">
              <span className="text-[8px] text-slate-500 font-bold uppercase block mb-1">Mesafe</span>
              <span className="text-sm font-black text-white italic">{routeDetails.distance} km</span>
            </div>
            <div className="bg-white/5 p-2 rounded-xl border border-white/5">
              <span className="text-[8px] text-slate-500 font-bold uppercase block mb-1">Yakıt Maliyeti</span>
              <span className="text-sm font-black text-white italic">{routeDetails.fuelCost} TL</span>
            </div>
            <div className="bg-white/5 p-2 rounded-xl border border-white/5">
              <span className="text-[8px] text-slate-500 font-bold uppercase block mb-1">COâ‚‚ Salınımı</span>
              <span className="text-sm font-black text-white italic">{routeDetails.co2} kg</span>
            </div>
          </div>

          {/* Traffic Density Segment & Legend */}
          {(() => {
            const blue = routeDetails.bluePct !== undefined ? routeDetails.bluePct : 60;
            const orange = routeDetails.orangePct !== undefined ? routeDetails.orangePct : 30;
            const red = routeDetails.redPct !== undefined ? routeDetails.redPct : 10;
            const purple = routeDetails.purplePct !== undefined ? routeDetails.purplePct : 0;
            const pink = routeDetails.pinkPct !== undefined ? routeDetails.pinkPct : 0;
            
            return (
              <div className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-2 text-left">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">🗺️ï¸ GÜZERGAH TRAFİK DAĞILIMI VE LEJANDI</span>
                
                {/* Multi-segment progress bar */}
                <div className="h-2 w-full rounded-full bg-slate-800 flex overflow-hidden">
                  <div style={{ width: `${blue}%` }} className="bg-blue-700 transition-all" title="Açık" />
                  <div style={{ width: `${orange}%` }} className="bg-amber-500 transition-all" title="Yoğun" />
                  <div style={{ width: `${red}%` }} className="bg-rose-500 transition-all" title="Kilit" />
                  <div style={{ width: `${purple}%` }} className="bg-purple-500 transition-all" title="Çalışma" />
                  <div style={{ width: `${pink}%` }} className="bg-pink-500 transition-all" title="Kaza" />
                </div>
                
                {/* Legend Labels */}
                <div className="grid grid-cols-3 gap-1.5 text-[7.5px] font-bold text-slate-400">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-700" />
                    <span>Açık (%{blue})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Yoğun (%{orange})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>Kilit (%{red})</span>
                  </div>
                  {purple > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                      <span>Çalışma (%{purple})</span>
                    </div>
                  )}
                  {pink > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-pink-500" />
                      <span>Kaza (%{pink})</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Toll Cost row (if Bosphorus is crossed) */}
          {routeDetails.tollCost > 0 && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 flex justify-between items-center text-left">
              <div className="flex flex-col">
                <span className="text-[8px] font-black text-amber-500 uppercase tracking-wider">GEÇİŞ ÜCRETİ ({routeDetails.tollName})</span>
                <span className="text-[10px] text-slate-400 font-bold">Kıtalararası geçiş ücreti</span>
              </div>
              <span className="text-sm font-black text-amber-400 italic font-mono">+{routeDetails.tollCost} TL</span>
            </div>
          )}

          {/* Total Cost block */}
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex justify-between items-center text-left">
            <span className="text-[9px] text-slate-400 font-black uppercase">TOPLAM SEYAHAT MALİYETİ:</span>
            <span className="text-md font-black text-white italic font-mono">
              {routeDetails.fuelCost + routeDetails.tollCost} TL
            </span>
          </div>

          <div className="text-[9px] text-slate-500 italic leading-snug">
            * Seyahat süresi ve maliyet analizleri, şu anki <b>%{data?.percentage || 35}</b> canlı trafik yoğunluğu endeksi temel alınarak hesaplanmıştır.
          </div>
        </div>
      )}
    </div>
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
          🗺️ï¸ Rota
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
                        ? "ğŸš¨ KAZA VE ARIZALAR" 
                        : "ğŸ“¢ TÜM DUYURULAR"}{" "}
                    ({filteredAnnouncements.length})
                  </span>
                  {selectedFilter !== "all" && (
                    <button 
                      onClick={() => setSelectedFilter("all")}
                      className="text-[8px] text-indigo-400 hover:text-white uppercase font-bold tracking-tighter"
                    >
                      Filtreyi Temizle Ã—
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
                          
                          if (!cleanText.toLowerCase().includes("istanbul") && !cleanText.toLowerCase().includes("iÌ‡stanbul")) {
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
          <span className="text-5xl font-black italic">{weatherData.temp}Â°</span>
          <span className="text-[11px] font-bold text-blue-300 uppercase">{weatherData.condition}</span>
        </div>
        <div className="w-px h-12 bg-white/10" />
        <div className="flex flex-col gap-1.5 text-[13px] font-bold text-slate-400">
          <span>Hissedilen: <b className="text-white">{weatherData.feelsLike}Â°</b></span>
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
          title="ğŸŒ§ï¸ 12 SAATLİK YAĞIŞ OLASILIKLARI"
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
          title="ğŸŒ¡ï¸ 24 SAATLİK SICAKLIK EĞRİSİ"
          subtitle={weatherData.location}
          expandedContent={
            <div className="text-white">
              <svg viewBox={`0 0 ${tempCurve.W} ${tempCurve.H}`} className="w-full h-64">
                <defs><linearGradient id="tempGradBig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgb(251,146,60)" stopOpacity="0.3" /><stop offset="100%" stopColor="rgb(251,146,60)" stopOpacity="0" /></linearGradient></defs>
                <path d={`${tempCurve.d} L${tempCurve.pts[tempCurve.pts.length - 1].x},${tempCurve.H} L${tempCurve.pts[0].x},${tempCurve.H} Z`} fill="url(#tempGradBig)" />
                <path d={tempCurve.d} fill="none" stroke="rgb(251,146,60)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx={tempCurve.pts[0].x} cy={tempCurve.pts[0].y} r="6" fill="rgb(251,146,60)" stroke="white" strokeWidth="3" />
                {tempCurve.pts.filter((_: any, i: number) => i % 3 === 0).map((p: any, i: number) => (
                  <text key={i} x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fontWeight="bold" fill="rgb(251,146,60)">{p.temp}Â°</text>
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
                <text key={i} x={p.x} y={p.temp === tempCurve.min ? p.y + 12 : p.y - 6} textAnchor="middle" className="text-[8px] font-bold" fill={p.temp === tempCurve.max ? "rgb(251,146,60)" : "rgb(96,165,250)"}>{p.temp}Â°</text>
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
          title="ğŸ“† 5 GÜNLÜK TAHMİN"
          subtitle={weatherData.location}
          expandedContent={
            <div className="flex flex-col gap-3 text-white">
              {weatherData.forecast.map((f: any, i: number) => (
                <div key={i} className="flex items-center justify-between bg-white/5 rounded-2xl px-6 py-4">
                  <span className="text-lg font-black text-slate-300 uppercase w-20">{f.date}</span>
                  <span className="text-lg font-medium text-slate-400 flex-1 text-center">{f.condition}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black text-white">{f.max}Â°</span>
                    <span className="text-lg font-bold text-slate-500">{f.min}Â°</span>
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
                  <span className="text-[14px] font-black text-white">{f.max}Â°</span>
                  <span className="text-[13px] font-bold text-slate-500">{f.min}Â°</span>
                </div>
              </div>
            ))}
          </div>
        </ExpandableSection>
      )}
    </div>
  );
}
