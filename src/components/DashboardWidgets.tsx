"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Cloud, CloudRain, Sun, Wind, Map, ArrowUpRight, Loader2, X, Maximize2, Activity, Navigation, ChevronUp, Droplets, Compass, ExternalLink, Car, ShieldCheck, CloudSun, CloudFog, Snowflake, CloudLightning, AlertTriangle, Construction, Shirt, Sunrise, Sunset, Thermometer, Zap, Settings, Check, MapPin, Search, RotateCw, Calendar, Info } from "lucide-react";
import { clsx } from "clsx";
import { useWidgetModal } from "@/context/WidgetModalContext";
import { toast } from "react-hot-toast";
import { TrafficInfoPanel, WeatherInfoPanel } from "./WidgetModalPanels";

const getWindDirectionName = (deg: number) => {
  const directions = [
    "Kuzeyden", "Kuzeydoğudan", "Doğudan", "Güneydoğudan", 
    "Güneyden", "Güneybatıdan", "Batıdan", "Kuzeybatıdan"
  ];
const index = Math.round(deg / 45) % 8;
  return directions[index];
};

function TrafficAnnouncementsOverlay({ announcements, isVisible }: { announcements: any[], isVisible: boolean }) {
  if (!isVisible || !announcements || announcements.length === 0) return null;

  // Split announcements into 3 bands
  const band1 = announcements.filter((_, i) => i % 3 === 0);
  const band2 = announcements.filter((_, i) => i % 3 === 1);
  const band3 = announcements.filter((_, i) => i % 3 === 2);

  // If a band is empty, try to fill it from others to ensure 3 bands
  const allBands = [band1, band2, band3];
  
  return (
    <div className="fixed inset-0 z-[10000] bg-slate-950/95 backdrop-blur-2xl flex flex-col justify-center items-center pointer-events-none animate-in fade-in zoom-in duration-500">
      <div className="w-full flex flex-col gap-8 lg:gap-16 py-10 lg:py-20 overflow-hidden">
        {allBands.map((band, idx) => (
          band.length > 0 && (
            <div key={idx} className="relative flex overflow-hidden">
               <div 
                 className={clsx(
                   "flex whitespace-nowrap gap-12 items-center",
                   idx % 2 === 0 ? "animate-marquee-left" : "animate-marquee-right"
                 )}
                 style={{ "--duration": idx === 1 ? '60s' : idx === 2 ? '50s' : '40s' } as any}
               >
                 {[...band, ...band, ...band, ...band].map((item, i) => (
                   <div key={i} className="flex items-center gap-8 px-12 py-8 bg-white/5 border border-white/10 rounded-[3rem] backdrop-blur-md">
                      <span className="text-3xl lg:text-5xl font-black text-white italic leading-tight max-w-[70vw] whitespace-normal">
                        {item.text}
                      </span>
                      <div className="w-3 h-32 bg-indigo-500/20 rounded-full shrink-0" />
                   </div>
                 ))}
               </div>
            </div>
          )
        ))}
      </div>
      
      {/* Decorative Header */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 flex items-center gap-6 bg-white/5 px-10 py-5 rounded-full border border-white/10 backdrop-blur-xl">
        <div className="w-6 h-6 bg-red-500 rounded-full animate-pulse shadow-[0_0_25px_rgba(239,68,68,0.7)]" />
        <h2 className="text-4xl font-black text-white uppercase italic tracking-[0.2em] drop-shadow-lg">İBB CANLI TRAFİK DUYURULARI</h2>
      </div>
      
      <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-4">
        <div className="text-white/60 text-lg font-black uppercase italic tracking-widest bg-white/10 px-8 py-3 rounded-full border border-white/10">
          OKUMA HIZINDA OTOMATİK AKIŞ • {announcements.length} AKTİF DUYURU
        </div>
        <p className="text-indigo-400 text-sm font-bold uppercase tracking-tighter animate-bounce">Dashboarda dönmek için imleci çekin</p>
      </div>

      {/* Grid Pattern Background */}
      <div className="absolute inset-0 -z-10 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }} />
    </div>
  );
}


export function TrafficWidget() {
  const { openModal } = useWidgetModal();
  const [data, setData] = useState<any>(null);
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [prefs, setPrefs] = useState<any>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    fetch("/api/user/preferences")
      .then(res => res.json())
      .then(d => setPrefs(d.preferences?.dashboard || { 
        weather: { enabled: true, lat: 41.013, lon: 28.949, location: "İstanbul" }, 
        traffic: { enabled: true, lat: 41.013, lon: 28.949, location: "İstanbul" } 
      }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!prefs || prefs.traffic?.enabled === false) return;
    
    // Check cache
    const cached = localStorage.getItem("cache_traffic");
    if (cached) {
      const { data: cachedData, timestamp } = JSON.parse(cached);
      const isFresh = (new Date().getTime() - timestamp) < 1800000; // 30 mins
      if (isFresh && cachedData && cachedData.percentage !== undefined) {
        setData(cachedData);
        setLastUpdate(new Date(timestamp).toLocaleString("tr-TR"));
        return;
      }
    }

    fetchTraffic();
  }, [prefs]);

  const fetchTraffic = () => {
    fetch("/api/live-info?types=traffic")
      .then(res => res.json())
      .then(d => {
        if (d.traffic) {
          setData(d.traffic);
          const now = new Date().getTime();
          setLastUpdate(new Date(now).toLocaleString("tr-TR"));
          localStorage.setItem("cache_traffic", JSON.stringify({ data: d.traffic, timestamp: now }));
          // Save traffic history for trend/comparison features
          try {
            const hist = JSON.parse(localStorage.getItem("traffic_history") || "[]");
            hist.push({ time: now, value: d.traffic.percentage, anadolu: d.traffic.anadolu, avrupa: d.traffic.avrupa });
            const cutoff = now - 7 * 24 * 60 * 60 * 1000;
            localStorage.setItem("traffic_history", JSON.stringify(hist.filter((h: any) => h.time > cutoff)));
          } catch {}
        }
      })
      .catch(() => {});
  };

  if (!prefs) return <div className="h-full min-h-[250px] bg-slate-950 animate-pulse rounded-[2rem]" />;

  const trafficLoc = prefs.traffic?.location || prefs.weather?.location || "";
  const lat = prefs.traffic?.lat || prefs.weather?.lat || 0;
  const lon = prefs.traffic?.lon || prefs.weather?.lon || 0;

  // Koordinat bazlı kontrol (İstanbul/Kocaeli yaklaşık sınırları)
  const isInBounds = (lat >= 40.5 && lat <= 41.8 && lon >= 27.8 && lon <= 30.5);
  
  const isIstanbulOrIzmit = isInBounds || (
                            trafficLoc.toLowerCase().includes("istanbul") || 
                            trafficLoc.toLowerCase().includes("i̇stanbul") || 
                            trafficLoc.toLowerCase().includes("izmit") || 
                            trafficLoc.toLowerCase().includes("i̇zmit") ||
                            trafficLoc.toLowerCase().includes("kocaeli") ||
                            trafficLoc.toLowerCase().includes("gebze") ||
                            trafficLoc.toLowerCase().includes("körfez"));

  if (!prefs.traffic?.enabled || !isIstanbulOrIzmit) {
    return (
      <div className="relative">
        <div 
          className="bg-slate-950 p-6 rounded-[2rem] border-2 border-slate-800 flex flex-col justify-center items-center h-full min-h-[250px] relative overflow-hidden group hover:shadow-2xl hover:border-indigo-500 transition-all"
        >
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
              <Car className="w-8 h-8 text-slate-600" />
            </div>
            <p className="text-[12px] font-black text-slate-500 uppercase italic tracking-widest px-8">
              {!prefs.traffic?.enabled 
                ? "Trafik verileri isteğiniz üzerine gösterilmemektedir." 
                : "Trafik verisi bu lokasyon için (sadece İstanbul/İzmit) mevcut değildir."}
            </p>
          </div>
        </div>
        <div className="absolute bottom-4 left-4 z-30 flex items-center gap-2">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 bg-slate-800 hover:bg-indigo-600 rounded-xl transition-all text-white/50 hover:text-white"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
        {isSettingsOpen && <WidgetSettingsModal type="TRAFFIC" isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={() => window.location.reload()} initialPrefs={prefs} />}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="h-full min-h-[250px] bg-slate-950 p-6 rounded-[2rem] border-2 border-slate-800 flex flex-col justify-center items-center relative overflow-hidden">
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
          <p className="text-[12px] font-black text-slate-500 uppercase tracking-widest px-8">
            🚦 Canlı Trafik Durumu Yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  const hasAnnouncements = data.announcements && data.announcements.length > 0;
  const trendColor = data.trend.includes("Artış") ? "text-rose-400" : "text-emerald-400";

  return (
    <div className="relative h-full w-full">
      <div 
        className="h-full min-h-[250px] perspective-1000 group cursor-pointer"
        onClick={() => openModal("TRAFFIC")}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="relative w-full h-full flip-card transition-all duration-700 preserve-3d flip-card-inner">
          {/* FRONT FACE */}
          <div className="absolute inset-0 bg-slate-950 p-4 lg:p-5 rounded-[2rem] border-2 border-slate-800 flex flex-col h-full backface-hidden group-hover:shadow-2xl group-hover:border-indigo-500 transition-all">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform text-white">
              <Map className="w-20 h-20" />
            </div>
            
            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-black text-emerald-400 uppercase tracking-[0.3em] flex items-center gap-2 italic leading-none">
                  🚦 İBB CANLI TRAFİK
                  <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]"></span>
                </h3>
                <div className="flex items-center gap-4">
                   <span className={clsx("text-[14px] font-black uppercase italic tracking-widest", trendColor)}>
                      {data.trend}
                   </span>
                   <p className="text-[24px] font-black text-slate-400 uppercase tracking-tighter italic">
                     {lastUpdate}
                   </p>
                </div>
              </div>
              
              <div className="flex gap-6 items-center mt-2">
                    <div className="flex flex-col gap-4">
                       <div className="flex items-baseline gap-3">
                         <span className="font-black italic tracking-tighter leading-none text-6xl text-emerald-500">%{data.percentage}</span>
                         <span className="text-slate-400 text-[14px] font-black uppercase italic tracking-widest leading-none">{data.status}</span>
                       </div>
                       <div className="flex gap-6 text-[13px] font-black text-slate-400 uppercase italic">
                           <div className="flex flex-col">
                             <span className="opacity-50 text-[9px] mb-0.5">ANADOLU</span>
                             <span className="text-white text-[22px] tracking-tighter">%{data.anadolu}</span>
                           </div>
                           <div className="flex flex-col">
                             <span className="opacity-50 text-[9px] mb-0.5">AVRUPA</span>
                             <span className="text-white text-[22px] tracking-tighter">%{data.avrupa}</span>
                           </div>
                       </div>
                    </div>

                    {hasAnnouncements && (
                       <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-3 space-y-2">
                          <div className="flex items-center gap-2 mb-1">
                             <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
                             <span className="text-[12px] font-black text-amber-500 uppercase italic tracking-widest">GÜNCEL DUYURULAR</span>
                          </div>
                          <div className="flex flex-col gap-1.5 overflow-hidden">
                             {data.announcements.slice(0, 2).map((a: any, i: number) => (
                               <div key={i} className="flex items-center gap-2 text-slate-300">
                                  <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />
                                  <p className="text-[17px] truncate italic font-semibold">
                                     {a.text}
                                  </p>
                               </div>
                             ))}
                          </div>
                       </div>
                    )}
                 </div>
  
               <div className="flex justify-between items-center pt-3 border-t border-white/10 mt-1">
                  <p className="text-[12px] font-bold text-slate-500 uppercase tracking-widest italic">Detaylar için kartı çevirin</p>
                  <ArrowUpRight className="w-6 h-6 text-emerald-400/50 group-hover:text-emerald-400 transition-colors" />
               </div>
            </div>
          </div>
  
          {/* BACK FACE */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-950 to-slate-900 p-5 rounded-[2rem] border-2 border-indigo-500/30 flex flex-col h-full backface-hidden rotate-y-180 shadow-2xl overflow-hidden">
             <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_100%)] from-indigo-500" />
             
             <div className="relative z-10 flex flex-col h-full justify-between">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                   <h4 className="text-[11.5px] font-black text-indigo-400 uppercase italic tracking-[0.2em]">AKILLI SÜRÜŞ ASİSTANI</h4>
                   <div className="flex items-center gap-3">
                       <span className="text-[14px] font-black text-slate-500 uppercase tracking-tighter italic">{lastUpdate}</span>
                       <div className="p-1.5 bg-indigo-500/20 rounded-lg">
                          <ShieldCheck className="w-5 h-5 text-indigo-400" />
                       </div>
                   </div>
                </div>
  
                <div className="space-y-4 py-4">
                   {/* Journey Cost */}
                   <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex items-center justify-between group/cost hover:bg-white/10 transition-all">
                      <div className="flex items-center gap-3">
                         <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400 group-hover/cost:scale-110 transition-transform">
                            <Zap className="w-6 h-6" />
                         </div>
                         <div className="flex flex-col">
                            <div className="flex items-center gap-1">
                               <span className="text-[9.2px] font-black text-slate-500 uppercase tracking-widest">Yolculuk Maliyeti</span>
                               <span className="text-[9px] font-bold text-indigo-400/60 leading-none">i1</span>
                            </div>
                            <span className="text-[11.5px] font-bold text-slate-300">Ortalama 10 KM Mesafe</span>
                         </div>
                      </div>
                      <div className="text-right">
                         <span className="text-3xl font-black text-white italic tracking-tighter">{data.journeyCost} TL</span>
                      </div>
                   </div>

                   {/* Safety Score */}
                   <div className="space-y-2">
                      <div className="flex justify-between items-end">
                          <div className="flex items-center gap-1">
                            <span className="text-[10.5px] font-black text-slate-400 uppercase tracking-widest">Sürüş Güvenlik Skoru</span>
                            <span className="text-[9px] font-bold text-indigo-400/60 leading-none">i2</span>
                          </div>
                         <span className={clsx("text-3xl font-black italic", 
                           data.safetyScore > 7 ? "text-emerald-400" : data.safetyScore > 4 ? "text-amber-400" : "text-rose-400"
                         )}>{data.safetyScore}/10</span>
                      </div>
                      <div className="h-2.5 bg-white/5 rounded-full overflow-hidden border border-white/5 p-[1px]">
                         <div 
                           className={clsx("h-full rounded-full transition-all duration-1000", 
                             data.safetyScore > 7 ? "bg-emerald-500" : data.safetyScore > 4 ? "bg-amber-500" : "bg-rose-500"
                           )} 
                           style={{ width: `${data.safetyScore * 10}%` }}
                         />
                      </div>
                      <p className="text-[9.2px] text-slate-500 font-bold italic uppercase tracking-tighter">
                        {data.safetyScore > 7 ? "Yollar güvenli, keyifli sürüşler." : data.safetyScore > 4 ? "Dikkatli olun, orta derece risk." : "Yüksek risk! Takip mesafesini koruyun."}
                      </p>
                   </div>
                </div>
  
                 {/* Footnotes Section */}
                 <div className="mt-auto pt-2 border-t border-white/5 space-y-1">
                    <p className="text-[8px] text-slate-500 leading-tight italic">
                      <span className="font-black text-indigo-400/80 mr-1">i1:</span> 10 km yol, trafik ve 8L/100km tüketim bazlı maliyet.
                    </p>
                    <p className="text-[8px] text-slate-500 leading-tight italic">
                      <span className="font-black text-indigo-400/80 mr-1">i2:</span> Hız, frenleme ve takip mesafesi güvenlik puanı.
                    </p>
                 </div>
  
                 <div className="flex justify-between items-center pt-2 border-t border-white/5 mt-1">
                    <p className="text-[9.2px] font-medium text-slate-500 italic">Haritayı açmak için tıklayın</p>
                    <ArrowUpRight className="w-5 h-5 text-indigo-400" />
                 </div>
              </div>
           </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-4 z-[60] flex items-center gap-2">
        <button 
          onClick={(e) => { e.stopPropagation(); fetchTraffic(); }}
          className="p-2 bg-slate-900/90 hover:bg-emerald-600 rounded-xl transition-all text-white border border-white/20 shadow-lg backdrop-blur-md hover:scale-105 active:scale-95"
          title="Yenile"
        >
          <RotateCw className="w-5 h-5" />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); setIsSettingsOpen(true); }}
          className="p-2 bg-slate-900/90 hover:bg-emerald-600 rounded-xl transition-all text-white border border-white/20 shadow-lg backdrop-blur-md hover:scale-105 active:scale-95"
          title="Ayarlar"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
      {isSettingsOpen && <WidgetSettingsModal type="TRAFFIC" isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={() => window.location.reload()} initialPrefs={prefs} />}
      {isHovered && typeof document !== 'undefined' && createPortal(
        <TrafficAnnouncementsOverlay announcements={data.announcements} isVisible={isHovered} />,
        document.body
      )}
    </div>
  );
}

const getWeatherIcon = (code: number, size = 28) => {
  if (code === 0) return <Sun className={`w-${size} h-${size} text-amber-400`} />;
  if (code <= 3) return <CloudSun className={`w-${size} h-${size} text-blue-200`} />;
  if (code <= 48) return <CloudFog className={`w-${size} h-${size} text-slate-300`} />;
  if (code <= 65) return <CloudRain className={`w-${size} h-${size} text-blue-400`} />;
  if (code <= 75) return <Snowflake className={`w-${size} h-${size} text-sky-100`} />;
  if (code <= 82) return <CloudLightning className={`w-${size} h-${size} text-indigo-400`} />;
  return <Cloud className={`w-${size} h-${size} text-slate-200`} />;
};

const getClothingAdvice = (temp: number) => {
  if (temp > 25) return "Tişört / İnce Kıyafetler";
  if (temp > 18) return "Hafif Ceket / Sweatshirt";
  if (temp > 10) return "Ceket / Mont";
  return "Kalın Mont / Bere / Atkı";
};
export function WeatherWidget() {
  const { openModal } = useWidgetModal();
  const [weather, setWeather] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState<any>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    fetch("/api/user/preferences")
      .then(res => res.json())
      .then(d => setPrefs(d.preferences?.dashboard || { weather: { enabled: true, lat: 41.013, lon: 28.949, location: "İstanbul" }, traffic: { enabled: true } }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!prefs || prefs.weather?.enabled === false) {
      setLoading(false);
      return;
    }
    
    // Check cache
    const cacheKey = `cache_weather_${prefs.weather.lat}_${prefs.weather.lon}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const { data: cachedData, timestamp } = JSON.parse(cached);
      const isFresh = (new Date().getTime() - timestamp) < 1800000; // 30 mins
      if (isFresh) {
        setWeather({
          ...cachedData,
          location: prefs.weather.location,
          lastUpdate: new Date(timestamp).toLocaleString("tr-TR")
        });
        setLoading(false);
        return;
      }
    }

    fetchWeather();
  }, [prefs]);

  const fetchWeather = () => {
    if (!prefs?.weather) return;
    const url = `/api/live-info?lat=${prefs.weather.lat}&lon=${prefs.weather.lon}&types=weather`;
    fetch(url)
      .then(res => res.json())
      .then(d => {
        if (d.weather) {
          const now = new Date().getTime();
          const weatherData = {
            ...d.weather,
            location: prefs.weather.location,
            lastUpdate: new Date(now).toLocaleString("tr-TR")
          };
          setWeather(weatherData);
          const cacheKey = `cache_weather_${prefs.weather.lat}_${prefs.weather.lon}`;
          localStorage.setItem(cacheKey, JSON.stringify({ data: d.weather, timestamp: now }));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  if (loading || !prefs) return <div className="h-full min-h-[250px] bg-indigo-900 animate-pulse rounded-[2rem]" />;

  if (!prefs.weather?.enabled) {
    return (
      <div className="relative">
        <div 
          className="bg-gradient-to-br from-blue-700 to-indigo-950 p-6 rounded-[2rem] border-2 border-white/10 flex flex-col justify-center items-center h-full min-h-[250px] relative overflow-hidden group hover:shadow-2xl transition-all"
        >
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CloudSun className="w-8 h-8 text-white/60" />
            </div>
            <p className="text-[12px] font-black text-white/60 uppercase italic tracking-widest px-8">
              Hava durumu verileri isteğiniz üzerine gösterilmemektedir.
            </p>
          </div>
        </div>
        <div className="absolute bottom-4 left-4 z-30 flex items-center gap-2">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 bg-white/10 hover:bg-blue-600 rounded-xl transition-all text-white/50 hover:text-white border border-white/10"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
        {isSettingsOpen && <WidgetSettingsModal type="WEATHER" isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={() => window.location.reload()} initialPrefs={prefs} />}
      </div>
    );
  }

  if (!weather) return null;

  const currentHour = new Date().getHours();
  const isNight = currentHour >= 20 || currentHour <= 6;

  return (
    <div className="relative h-full w-full">
      <div 
        className="h-full min-h-[250px] perspective-1000 group cursor-pointer"
        onClick={() => openModal("WEATHER")}
      >
        <div className="relative w-full h-full flip-card transition-all duration-700 preserve-3d flip-card-inner">
          {/* FRONT FACE */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-700 via-indigo-800 to-indigo-950 p-4 lg:p-5 rounded-[2rem] shadow-2xl text-white flex flex-col h-full backface-hidden border-2 border-white/10 transition-all">
            <div className="absolute -top-6 -right-6 opacity-10 group-hover:scale-110 transition-transform blur-[1px]">
              {getWeatherIcon(weather.code, 48)}
            </div>
            
            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                   <h3 className="text-[15px] font-black text-blue-200 uppercase tracking-[0.3em] italic leading-none drop-shadow-md">
                     🌤️ METEOROLOJİK ANALİZ
                   </h3>
                   <p className="text-[14px] font-black text-white/40 uppercase tracking-widest italic mt-1">{weather.location || "İstanbul - Merkez"}</p>
                </div>
                <p className="text-[24px] font-black text-blue-100/70 uppercase tracking-tighter italic">
                  {weather.lastUpdate}
                </p>
              </div>
  
              <div className="flex items-center justify-between gap-4 -mt-2">
                <div className="flex items-center gap-4">
                  <div className="relative">
                     <span className="text-7xl font-black leading-none tracking-tighter italic drop-shadow-2xl">{weather.temp}°</span>
                     <div className="absolute -right-8 top-1/2 -translate-y-1/2 flex items-end gap-1 h-12">
                        {weather.precipitation3h.map((p: number, i: number) => (
                          <div key={i} className="w-2.5 bg-blue-400/20 rounded-t-sm relative group/p">
                             <div className="w-full bg-blue-400 rounded-t-sm transition-all shadow-[0_0_10px_rgba(96,165,250,0.4)]" style={{ height: `${p}%` }}></div>
                             <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[12px] font-bold opacity-0 group-hover/p:opacity-100 whitespace-nowrap">%{p}</span>
                          </div>
                        ))}
                     </div>
                  </div>
                  <div className="flex flex-col ml-12">
                     <p className="text-[24px] font-black text-white uppercase tracking-widest italic leading-none drop-shadow-md">{weather.condition}</p>
                     <p className="text-[16px] font-black text-blue-200/50 uppercase italic mt-1.5">Hissedilen {weather.feelsLike}°</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-white/10 px-4 py-3 rounded-2xl border border-white/10 self-center hover:bg-white/20 transition-all backdrop-blur-md">
                   <Navigation 
                     className="w-7 h-7 text-emerald-400 drop-shadow-[0_0_12px_rgba(52,211,153,0.5)]" 
                     style={{ transform: `rotate(${weather.windDegree || 0}deg)` }} 
                   />
                   <div className="flex flex-col">
                      <span className="text-[19px] font-black italic leading-none text-emerald-400">{getWindDirectionName(weather.windDegree || 0)}</span>
                      <span className="text-[17px] font-bold opacity-60 mt-1.5">{weather.windSpeed || "12km/s"}</span>
                   </div>
                </div>
              </div>
  
               <div className="grid grid-cols-5 gap-2 mt-2 pt-2 border-t border-white/10">
                  <div className="w-4 h-4" /> {/* Spacer */}
                  {isNight ? (
                    <div className="col-span-4 flex items-center justify-between px-2.5 bg-white/5 rounded-xl py-1.5 border border-white/5">
                       <div className="flex items-center gap-3.5">
                          <div className="p-1.5 bg-indigo-500/20 rounded-lg">
                             <Thermometer className="w-5 h-5 text-indigo-400" />
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[12px] font-black text-indigo-300 uppercase">Yarın Sabah</span>
                             <span className="text-[14.4px] font-black italic">{weather.tomorrowMorning.condition} • {weather.tomorrowMorning.temp}°C</span>
                          </div>
                       </div>
                       <Zap className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    </div>
                  ) : (
                    <div className="col-span-4 flex justify-between items-center">
                      {weather.forecast?.map((f: any, i: number) => (
                        <div key={i} className="flex flex-col items-center gap-2 group/day">
                            <span className="text-[14px] font-black text-blue-200/70 uppercase tracking-wider">{f.date}</span>
                            <div className="scale-110 opacity-80 group-hover/day:scale-125 group-hover/day:opacity-100 transition-all drop-shadow-md">
                              {getWeatherIcon(f.code, 8)}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[17px] font-black text-white">{f.max}°</span>
                              <span className="text-[14px] font-black text-white/30">{f.min}°</span>
                            </div>
                        </div>
                      ))}
                    </div>
                  )}
               </div>
            </div>
          </div>
  
          {/* BACK FACE */}
          <div className="absolute inset-0 bg-slate-950 p-5 rounded-[2rem] border-2 border-indigo-500/30 flex flex-col h-full backface-hidden rotate-y-180 shadow-2xl overflow-hidden text-white">
             <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_100%)] from-blue-500" />
             
             <div className="relative z-10 flex flex-col h-full justify-between">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                   <h4 className="text-[13.2px] font-black text-blue-400 uppercase italic tracking-widest">AKILLI ASİSTAN ÖZETİ</h4>
                   <div className={clsx(
                     "px-2.5 py-1 rounded-lg text-[12px] font-bold",
                     weather.aqi < 50 ? "bg-emerald-500/20 text-emerald-400" : weather.aqi < 100 ? "bg-amber-500/20 text-amber-400" : "bg-rose-500/20 text-rose-400"
                   )}>
                     AQI: {weather.aqi}
                   </div>
                </div>
  
                <div className="grid grid-cols-2 gap-4 py-4">
                   <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-indigo-500/10 rounded-xl">
                       <Shirt className="w-6 h-6 text-indigo-400" />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10.5px] font-black opacity-50 uppercase">Günün Kombini</span>
                         <span className="text-[13.2px] font-black italic text-indigo-300 leading-tight">{weather.clothingAdvice}</span>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-blue-500/10 rounded-xl">
                       <Activity className="w-6 h-6 text-blue-400" />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10.5px] font-black opacity-50 uppercase">Aktivite</span>
                         <span className="text-[13.2px] font-black italic text-blue-300">Skor: {weather.activityScore}/10</span>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-amber-500/10 rounded-xl">
                       <Droplets className="w-6 h-6 text-amber-400" />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10.5px] font-black opacity-50 uppercase">Alerji / Polen</span>
                         <span className="text-[13.2px] font-black italic text-amber-300">
                           {weather.pollen.grass > 1 ? "Yüksek" : "Düşük"}
                         </span>
                      </div>
                   </div>
                   <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-rose-500/10 rounded-xl">
                       <Calendar className="w-6 h-6 text-rose-400" />
                      </div>
                      <div className="flex flex-col">
                         <span className="text-[10.5px] font-black opacity-50 uppercase">Önemli Gün</span>
                         <span className="text-[13.2px] font-black italic text-rose-300 leading-tight">
                           {prefs.weather?.holidayEnabled && weather.holiday ? weather.holiday : "Yok"}
                         </span>
                      </div>
                   </div>
                </div>
  
                <div className="flex justify-between items-center pt-3 border-t border-white/10 mt-auto">
                   <p className="text-[10.5px] font-medium text-slate-500 italic">Detaylar için tıklayın</p>
                   <ArrowUpRight className="w-5 h-5 text-blue-400" />
                </div>
             </div>
          </div>
        </div>
      </div>
      
      <div className="absolute bottom-4 left-4 z-[60] flex items-center gap-2">
        <button 
          onClick={(e) => { e.stopPropagation(); fetchWeather(); }}
          className="p-2 bg-slate-900/90 hover:bg-blue-600 rounded-xl transition-all text-white border border-white/20 shadow-lg backdrop-blur-md hover:scale-105 active:scale-95"
          title="Yenile"
        >
          <RotateCw className="w-5 h-5" />
        </button>
        <button 
          onClick={(e) => { e.stopPropagation(); setIsSettingsOpen(true); }}
          className="p-2 bg-slate-900/90 hover:bg-blue-600 rounded-xl transition-all text-white border border-white/20 shadow-lg backdrop-blur-md hover:scale-105 active:scale-95"
          title="Ayarlar"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>
      {isSettingsOpen && <WidgetSettingsModal type="WEATHER" isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onSave={() => window.location.reload()} initialPrefs={prefs} />}
    </div>
  );
}

export function HeaderWidgetSummary() {
  const { openModal } = useWidgetModal();
  const [data, setData] = useState<any>(null);
  const [prefs, setPrefs] = useState<any>(null);

  useEffect(() => {
    fetch("/api/user/preferences")
      .then(res => res.json())
      .then(d => setPrefs(d.preferences?.dashboard || { weather: { enabled: true, lat: 41.013, lon: 28.949, location: "İstanbul" }, traffic: { enabled: true } }))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!prefs) return;
    const fetchAll = () => {
      const url = `/api/live-info?lat=${prefs.weather?.lat || 41.013}&lon=${prefs.weather?.lon || 28.949}&types=weather,traffic`;
      fetch(url)
        .then(res => res.json())
        .then(d => setData(d))
        .catch(() => {});
    };
    fetchAll();
  }, [prefs]);

  useEffect(() => {
    if (!prefs || !data) return;
    const fetchInterval = () => {
      const url = `/api/live-info?lat=${prefs.weather?.lat || 41.013}&lon=${prefs.weather?.lon || 28.949}&types=weather,traffic`;
      fetch(url)
        .then(res => res.json())
        .then(d => {
          setData((prev: any) => (prev ? { ...prev, ...d } : d));
        })
        .catch(() => {});
    };
    const interval = setInterval(fetchInterval, 600000); // 10 minutes (600,000 ms)
    return () => clearInterval(interval);
  }, [prefs, !!data]);

  const getWeatherIcon = (cond: string) => {
    if (!cond) return <Sun className="w-4 h-4 text-amber-500" />;
    const c = cond.toLowerCase();
    if (c.includes("güneş")) return <Sun className="w-4 h-4 text-amber-500 animate-[spin_20s_linear_infinite]" />;
    if (c.includes("yağmur") || c.includes("çiseleme")) return <CloudRain className="w-4 h-4 text-blue-400" />;
    if (c.includes("kar")) return <Wind className="w-4 h-4 text-slate-200" />;
    if (c.includes("bulut") || c.includes("sis")) return <Cloud className="w-4 h-4 text-slate-400" />;
    return <Sun className="w-4 h-4 text-amber-500" />;
  };

  if (!data || !prefs) return null;

  const trafficLoc = prefs.traffic?.location || prefs.weather?.location || "";
  const lat = prefs.traffic?.lat || prefs.weather?.lat || 0;
  const lon = prefs.traffic?.lon || prefs.weather?.lon || 0;

  const isInBounds = (lat >= 40.5 && lat <= 41.8 && lon >= 27.8 && lon <= 30.5);
  const isIstanbulOrIzmit = isInBounds || (
                            trafficLoc.toLowerCase().includes("istanbul") || 
                            trafficLoc.toLowerCase().includes("i̇stanbul") || 
                            trafficLoc.toLowerCase().includes("izmit") || 
                            trafficLoc.toLowerCase().includes("i̇zmit") ||
                            trafficLoc.toLowerCase().includes("kocaeli") ||
                            trafficLoc.toLowerCase().includes("gebze") ||
                            trafficLoc.toLowerCase().includes("körfez"));

  return (
    <div className="hidden lg:flex items-center gap-6">
      {prefs.weather?.enabled && (
        <div onClick={() => openModal("WEATHER")} className="flex flex-col items-end cursor-pointer group">
          <div className="flex items-center gap-2.5 text-[13.8px] font-black text-slate-800 dark:text-white group-hover:text-blue-500 transition-colors italic">
            {getWeatherIcon(data.weather?.condition)}
            <div className="flex flex-col items-start leading-none">
              <span>{(data.weather?.temp || 0)}°C</span>
              <span className="text-[9.2px] text-slate-400 uppercase tracking-widest mt-0.5">{data.weather?.condition}</span>
            </div>
          </div>
        </div>
      )}
      {prefs.traffic?.enabled && isIstanbulOrIzmit && (
        <div onClick={() => openModal("TRAFFIC")} className="flex flex-col items-end cursor-pointer group">
          <div className={clsx("flex items-center gap-2.5 text-[13.8px] font-black transition-colors italic leading-none",
            (data.traffic?.percentage || 0) > 70 ? "text-red-500" : (data.traffic?.percentage || 0) > 40 ? "text-amber-500" : "text-emerald-500"
          )}>
            <Car className="w-4 h-4" />
            <div className="flex flex-col items-start leading-none">
              <span>%{(data.traffic?.percentage || 0)}</span>
              <span className="text-[9.2px] text-slate-400 uppercase tracking-widest mt-0.5">TRAFİK</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function GlobalWidgetModals() {
  const { activeModal, closeModal } = useWidgetModal();
  const [data, setData] = useState<any>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [isCompact, setIsCompact] = useState(false);
  const [showPanel, setShowPanel] = useState(true);
  const [trafficHistory, setTrafficHistory] = useState<any[]>([]);
  const [trafficZoom, setTrafficZoom] = useState(12);
  const [weatherZoom, setWeatherZoom] = useState(8);
  const [customMapUrl, setCustomMapUrl] = useState<string>("");
  const [routeDetails, setRouteDetails] = useState<any>(null);

  const handleTrafficZoom = (delta: number) => {
    setTrafficZoom(prev => Math.min(18, Math.max(1, prev + delta)));
  };

  const handleWeatherZoom = (delta: number) => {
    setWeatherZoom(prev => Math.min(18, Math.max(1, prev + delta)));
  };

  useEffect(() => {
    const handleResize = () => {
      setIsCompact(window.innerWidth < 1400);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    setCustomMapUrl("");
    setRouteDetails(null);
    if (activeModal === "TRAFFIC") {
      setLoading(true);
      Promise.all([
        fetch("/api/live-info?types=traffic").then(res => res.json()),
        fetch("/api/user/preferences").then(res => res.json())
      ])
        .then(([trafficData, prefData]) => {
          const tPrefs = prefData.preferences?.dashboard?.traffic || {};
          setData({
            ...trafficData.traffic,
            prefs: tPrefs
          });
          setLoading(false);
        })
        .catch(() => setLoading(false));
      // Load traffic history
      try { setTrafficHistory(JSON.parse(localStorage.getItem("traffic_history") || "[]")); } catch { setTrafficHistory([]); }
    }
    if (activeModal === "WEATHER") {
      setLoading(true);
      fetch("/api/user/preferences")
        .then(res => res.json())
        .then(prefData => {
          const p = prefData.preferences?.dashboard || {};
          const lat = p.weather?.lat || 41.013;
          const lon = p.weather?.lon || 28.949;
          const cityName = p.weather?.location || "İstanbul";
          return fetch(`/api/live-info?lat=${lat}&lon=${lon}&types=weather,prayerTimes`)
            .then(r => r.json())
            .then(apiData => ({ apiData, lat, lon, cityName, prefs: p }));
        })
        .then(({ apiData, lat, lon, cityName, prefs }) => {
          if (apiData.weather) {
            setWeatherData({ 
              ...apiData.weather, 
              location: cityName, 
              lat, 
              lon, 
              prayerTimes: apiData.prayerTimes,
              prayerTimesEnabled: prefs.weather?.prayerTimesEnabled,
              ramadanModeEnabled: prefs.weather?.ramadanModeEnabled
            });
          }
          setLoading(false);
        })
        .catch((err) => {
          console.error("Weather data fetch error:", err);
          setLoading(false);
        });
    }
  }, [activeModal]);

  if (activeModal === "NONE") return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-[98vw] h-[95vh] rounded-[3rem] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">
        <div className="p-4 lg:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 shrink-0">
          <h2 className="text-xl lg:text-2xl font-black text-slate-900 flex items-center gap-2 uppercase tracking-tight italic">
            {activeModal === "TRAFFIC" ? (
              <><Map className="w-6 h-6 text-indigo-600" /> İBB Canlı Trafik Haritası</>
            ) : (
              <><Cloud className="w-6 h-6 text-blue-600" /> Meteorolojik Analiz</>
            )}
          </h2>
          <div className="flex items-start gap-4">
            <button
              onClick={() => setShowPanel(!showPanel)}
              className={clsx(
                "px-6 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all shadow-md text-white mt-1",
                activeModal === "TRAFFIC" ? "bg-indigo-600 hover:bg-indigo-700" : "bg-blue-600 hover:bg-blue-700"
              )}
            >
              {showPanel ? "Paneli Gizle" : "Detayları Göster"}
            </button>
            <button 
              onClick={() => setIsCompact(!isCompact)}
              className={clsx(
                "px-6 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all shadow-md text-white mt-1",
                activeModal === "TRAFFIC" ? "bg-indigo-600 hover:bg-indigo-700" : "bg-blue-600 hover:bg-blue-700"
              )}
            >
              {isCompact ? "Görünümü Genişlet" : "Haritayı Odakla"}
            </button>
            <div className="flex flex-col items-end gap-1.5">
              <button 
                onClick={closeModal} 
                className={clsx(
                  "p-2 lg:p-3 rounded-full transition-colors text-slate-700",
                  activeModal === "TRAFFIC" 
                    ? "bg-slate-200 hover:bg-indigo-600 hover:text-white" 
                    : "bg-slate-200 hover:bg-blue-600 hover:text-white"
                )}
              >
                <X className="w-6 h-6" />
              </button>
              {activeModal === "WEATHER" && weatherData?.location && (
                <span className="text-[12px] font-black text-slate-500 uppercase tracking-widest mr-1 italic">
                  📍 {weatherData.location}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex-1 flex bg-slate-100 overflow-hidden relative">
          {activeModal === "TRAFFIC" ? (
             <div className="flex-1 flex h-full">
               {/* Map Container */}
               <div 
                  onMouseEnter={() => setIsCompact(true)}
                  onMouseLeave={() => { if (window.innerWidth >= 1400) setIsCompact(false); }}
                  onWheel={(e) => {
                    if (isCompact) {
                      handleTrafficZoom(e.deltaY > 0 ? -1 : 1);
                    }
                  }}
                  className="flex-1 h-full relative group/map overflow-hidden bg-slate-200"
                >
                   <div className="flex-1 relative h-full">
                     {customMapUrl.startsWith("leaflet-route://") && routeDetails?.coordinates ? (
                        <TrafficRouteMap 
                           coordinates={routeDetails.coordinates}
                           startLoc={routeDetails.coordinates[0]}
                           endLoc={routeDetails.coordinates[routeDetails.coordinates.length - 1]}
                           trafficPercentage={data?.percentage || 35}
                           duration={routeDetails.duration}
                           distance={routeDetails.distance}
                           announcements={data?.announcements || []}
                         />
                      ) : (
                        <iframe 
                          src={customMapUrl || `https://yandex.com/map-widget/v1/?l=sat,trf&ll=${data?.lon || 28.949}%2C${data?.lat || 41.013}&z=${trafficZoom}&pt=${data?.lon || 28.949}%2C${data?.lat || 41.013},pm2rdl`} 
                          className={clsx("w-full h-full border-none", "pointer-events-auto")}
                          allowFullScreen
                        />
                      )}
                     
                     /* Location Arrow Overlay Removed */

                     {/* Custom Zoom Controls to keep center */}
                     <div className="absolute right-6 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-2">
                        <button onClick={() => handleTrafficZoom(1)} className="w-12 h-12 bg-white hover:bg-indigo-600 hover:text-white rounded-2xl shadow-2xl flex items-center justify-center font-black text-2xl transition-all border border-slate-200 active:scale-90">+</button>
                        <button onClick={() => handleTrafficZoom(-1)} className="w-12 h-12 bg-white hover:bg-indigo-600 hover:text-white rounded-2xl shadow-2xl flex items-center justify-center font-black text-2xl transition-all border border-slate-200 active:scale-90">−</button>
                     </div>
                   </div>
                   
                   {/* Overlay Stats */}
                   <div className="absolute inset-0 pointer-events-none">
                      <div className="relative w-full h-full">
                         
                         {/* GENEL - Top Center when not compact (moves to left when route active) */}
                         <div 
                           className={clsx(
                             "absolute pointer-events-auto transition-all duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                             routeDetails 
                               ? "bottom-36 left-8" 
                               : (isCompact ? "top-20 left-1/2 -translate-x-1/2 -translate-y-1/2" : "top-10 left-1/2 -translate-x-1/2")
                           )}
                         >
                            <div className={clsx(
                              "bg-slate-900/90 backdrop-blur-xl rounded-[2.5rem] border-indigo-500 shadow-2xl flex flex-col items-center transition-all group/stat",
                              (!routeDetails && isCompact) ? "p-4 border-2 min-w-[100px] scale-90" : "p-6 border-4 min-w-[160px]"
                            )}>
                               <span className="text-[9px] font-black text-indigo-400 uppercase italic mb-1 tracking-widest">GENEL YOĞUNLUK</span>
                               <span className={clsx("font-black text-white italic leading-none tracking-tighter", (!routeDetails && isCompact) ? "text-2xl" : "text-6xl")}>%{data?.percentage || "..."}</span>
                            </div>
                         </div>

                         {/* AVRUPA - Far Left Center when not compact (moves next to GENEL when route active) */}
                         <div 
                           className={clsx(
                             "absolute pointer-events-auto transition-all duration-700 delay-75 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                             routeDetails 
                               ? "bottom-36 left-[200px]" 
                               : (isCompact ? "top-20 left-[25%] -translate-x-1/2 -translate-y-1/2" : "left-8 top-1/2 -translate-y-1/2")
                           )}
                         >
                            <div className={clsx(
                              "bg-white/90 backdrop-blur-xl rounded-[2rem] border-blue-500/30 shadow-2xl flex flex-col items-center transition-all group/stat",
                              (!routeDetails && isCompact) ? "p-3 border min-w-[80px] scale-90" : "p-6 border-2 min-w-[140px]"
                            )}>
                               <span className="text-[8px] font-black text-blue-600 uppercase italic mb-1 tracking-widest">AVRUPA YAKASI</span>
                               <span className={clsx("font-black text-slate-900 italic leading-none", (!routeDetails && isCompact) ? "text-xl" : "text-4xl")}>%{data?.avrupa || "..."}</span>
                            </div>
                         </div>

                         {/* ANADOLU - Far Right Center when not compact (moves next to AVRUPA when route active) */}
                         <div 
                           className={clsx(
                             "absolute pointer-events-auto transition-all duration-700 delay-150 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                             routeDetails 
                               ? "bottom-36 left-[370px]" 
                               : (isCompact ? "top-20 left-[75%] -translate-x-1/2 -translate-y-1/2" : "right-8 top-1/2 -translate-y-1/2")
                           )}
                         >
                            <div className={clsx(
                              "bg-white/90 backdrop-blur-xl rounded-[2rem] border-emerald-500/30 shadow-2xl flex flex-col items-center transition-all group/stat",
                              (!routeDetails && isCompact) ? "p-3 border min-w-[80px] scale-90" : "p-5 border-2 min-w-[140px]"
                            )}>
                               <span className="text-[8px] font-black text-emerald-600 uppercase italic mb-1 tracking-widest">ANADOLU YAKASI</span>
                               <span className={clsx("font-black text-slate-900 italic leading-none", (!routeDetails && isCompact) ? "text-xl" : "text-4xl")}>%{data?.anadolu || "..."}</span>
                            </div>
                         </div>

                      </div>
                   </div>

                   <div className="absolute top-6 left-6 z-20 flex flex-col gap-4 no-print">
                      <a href="https://uym.ibb.gov.tr/yharita6/" target="_blank" rel="noopener noreferrer" className="bg-slate-900/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase italic shadow-2xl flex items-center gap-3 hover:scale-105 transition-all border border-white/10">
                         İBB PORTALINA GİT <ExternalLink className="w-4 h-4 text-indigo-400" />
                      </a>
                   </div>

                   {routeDetails && (
                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-40 bg-slate-900/90 backdrop-blur-2xl border-t-2 border-indigo-500 px-8 py-5 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.6)] flex items-center gap-10 min-w-[600px] animate-in slide-in-from-bottom-10 duration-700 pointer-events-none">
                        <div className="flex flex-col items-center whitespace-nowrap">
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">TOPLAM</span>
                          <span className="text-3xl font-black text-white italic">{routeDetails.duration} dk</span>
                          <span className="text-xs font-bold text-slate-500">{routeDetails.distance} km</span>
                        </div>
                        <div className="w-px h-16 bg-white/10" />
                        <div className="flex-1 w-full bg-slate-800/50 rounded-2xl h-16 flex items-center px-6 relative border border-white/5">
                           <div className="absolute top-1/2 left-6 right-6 h-1 bg-slate-700 -translate-y-1/2 rounded-full overflow-hidden">
                             <div className="h-full bg-indigo-500 w-1/3" />
                           </div>
                           
                           <div className="relative w-full flex justify-between z-10">
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-indigo-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">1. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.35))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance ? (routeDetails.distance / 3) : 0).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ÇIKIŞ & BAŞLANGIÇ</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.startName})</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-blue-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">2. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.40))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance ? (routeDetails.distance / 3) : 0).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ANA GÜZERGAH</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">(Çevre Yolları)</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-rose-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest">3. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.25))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance ? (routeDetails.distance / 3) : 0).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">HEDEFE YAKLAŞIM</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.endName})</span>
                             </div>
                           </div>
                        </div>
                      </div>
                    )}

                   {/* Legend/Info (Bottom Right) */}
                   <div className="absolute bottom-6 right-6 z-20 pointer-events-auto">
                      <div className="bg-slate-900/80 backdrop-blur-md px-6 py-4 rounded-3xl border border-white/5 flex items-center gap-4 text-white">
                         <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                         <span className="text-[9px] font-black uppercase italic tracking-widest">Akıcı</span>
                         <div className="w-2 h-2 rounded-full bg-amber-500 ml-2"></div>
                         <span className="text-[9px] font-black uppercase italic tracking-widest">Yoğun</span>
                         <div className="w-2 h-2 rounded-full bg-red-500 ml-2"></div>
                         <span className="text-[9px] font-black uppercase italic tracking-widest">Durma Noktası</span>
                      </div>
                   </div>
                </div>
                {/* Traffic Info Panel */}
                {showPanel && <TrafficInfoPanel data={data} trafficHistory={trafficHistory} setMapUrl={setCustomMapUrl} routeDetails={routeDetails} setRouteDetails={setRouteDetails} />}
             </div>
          ) : (
            <div className="flex-1 flex h-full relative">
               {loading && !weatherData && (
                <div className="absolute inset-0 z-[100] bg-slate-900/50 backdrop-blur-md flex flex-col items-center justify-center">
                  <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
                  <p className="text-white font-black italic uppercase text-xs tracking-widest">Hava Durumu Verileri Alınıyor...</p>
                </div>
              )}
              {/* Weather Info Panel */}
              {showPanel && weatherData && <WeatherInfoPanel weatherData={weatherData} />}
              <div className="flex-1 relative h-full overflow-hidden bg-slate-900">
                {weatherData ? (
                  <WeatherMap lat={weatherData.lat} lon={weatherData.lon} locationName={weatherData.location} />
                ) : (
                  <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 text-blue-500/20 animate-spin" />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function WeatherMap({ lat, lon }: any) {
  const [loading, setLoading] = useState(true);
  
  // Windy İleri Seviye Yağış & Radar URL'si
  // Bu URL hem mevcut radarı hem de gelecek saatlerin tahminini (rain layer) gösterir
  const windyUrl = `https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=9&level=surface&overlay=rain&product=ecmwf&menu=&message=&marker=true&calendar=now&location=coordinates&type=map&actualGrid=&patch=&detail=&detailLat=${lat}&detailLon=${lon}&metricWind=default&metricTemp=default&radarRange=-1`;

  return (
    <div className="w-full h-full relative bg-[#0a0f1e]">
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-[#0a0f1e]">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-blue-400 font-black italic uppercase text-[10px] tracking-widest">
            Profesyonel Tahmin Sistemleri Hazırlanıyor...
          </p>
        </div>
      )}
      
      <iframe
        src={windyUrl}
        className="w-full h-full border-0"
        onLoad={() => setLoading(false)}
        allow="geolocation"
        title="Windy Weather Forecast"
      />

      {/* Üst Bilgi Kartı */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
        <div className="bg-[#0a0f1e]/80 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/10 flex items-center gap-4 text-white shadow-2xl">
           <div className="flex items-center gap-2">
             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
             <span className="text-[10px] font-black uppercase italic tracking-widest text-slate-200">
               Canlı Radar & Tahmin Sistemi
             </span>
           </div>
           <div className="w-px h-4 bg-white/10"></div>
           <p className="text-[10px] font-black uppercase italic tracking-widest text-blue-400">
             Gelecek Saatleri Alttaki Çizelgeden İzleyebilirsiniz
           </p>
        </div>
      </div>
    </div>
  );
}


function WidgetSettingsModal({ type, isOpen, onClose, onSave, initialPrefs }: any) {
  const isWeather = type === "WEATHER";
  const key = isWeather ? "weather" : "traffic";
  
  const [prefs, setPrefs] = useState(initialPrefs);
  const [loading, setLoading] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const handleSelectLocation = (loc: any) => {
    const { lat, lon, display_name } = loc;
    const L = (window as any).L;
    const map = (document.getElementById("settings-map") as any)._leaflet_map;
    const marker = (document.getElementById("settings-map") as any)._leaflet_marker;
    
    if (map && marker) {
      const newLat = parseFloat(lat);
      const newLon = parseFloat(lon);
      map.setView([newLat, newLon], 13);
      marker.setLatLng([newLat, newLon]);
      
      const cityName = display_name.split(',')[0];
      marker.setIcon(L.divIcon({
        className: 'custom-div-icon',
        html: `
          <div class="flex flex-col items-center" style="transform: translate(-50%, -100%);">
            <div style="background: #4f46e5; color: white; padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 900; white-space: nowrap; margin-bottom: 4px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); border: 1px solid rgba(255,255,255,0.2);">
              ${cityName}
            </div>
            <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 12px solid #4f46e5; filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07));"></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0]
      }));

      setPrefs((p: any) => ({
        ...p,
        [key]: { ...p[key], lat: newLat, lon: newLon, location: cityName }
      }));
      setSearchResults([]);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const loadLeaflet = () => {
      if ((window as any).L) {
        initMap();
        return;
      }
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);

      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.onload = initMap;
      document.head.appendChild(script);
    };

    const initMap = () => {
      const L = (window as any).L;
      if (!L) return;
      
      const container = document.getElementById("settings-map");
      if (!container) return;
      
      // Cleanup previous map if any
      (container as any)._leaflet_id = null;
      
      const startLat = prefs[key]?.lat || 41.013;
      const startLon = prefs[key]?.lon || 28.949;
      
      const map = L.map("settings-map").setView([startLat, startLon], 10);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap'
      }).addTo(map);

      let marker = L.marker([startLat, startLon], { 
        draggable: true,
        icon: L.divIcon({
          className: 'custom-div-icon',
          html: `
            <div class="flex flex-col items-center" style="transform: translate(-50%, -100%);">
              <div style="background: #4f46e5; color: white; padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 900; white-space: nowrap; margin-bottom: 4px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); border: 1px solid rgba(255,255,255,0.2);">
                ${prefs[key]?.location || "BURASI"}
              </div>
              <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 12px solid #4f46e5; filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07));"></div>
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0]
        })
      }).addTo(map);

      // Store map and marker for external access (search)
      (container as any)._leaflet_map = map;
      (container as any)._leaflet_marker = marker;

      const updateLocation = async (lat: number, lon: number) => {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await res.json();
          const city = data.address.city || data.address.town || data.address.village || data.address.province || data.address.state || "Bilinmeyen Konum";
          const province = data.address.province || data.address.state || "";
          const displayLocation = `${city}${data.address.suburb ? ` - ${data.address.suburb}` : ''}${province && province !== city ? ` (${province})` : ''}`;
          
          setPrefs((p: any) => ({
            ...p,
            [key]: { ...p[key], lat, lon, location: displayLocation }
          }));
          
          // Update marker HTML if needed
          if (marker) {
            marker.setIcon(L.divIcon({
              className: 'custom-div-icon',
              html: `
                <div class="flex flex-col items-center" style="transform: translate(-50%, -100%);">
                  <div style="background: #4f46e5; color: white; padding: 4px 10px; border-radius: 8px; font-size: 10px; font-weight: 900; white-space: nowrap; margin-bottom: 4px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); border: 1px solid rgba(255,255,255,0.2);">
                    ${displayLocation}
                  </div>
                  <div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-top: 12px solid #4f46e5; filter: drop-shadow(0 4px 3px rgb(0 0 0 / 0.07));"></div>
                </div>
              `,
              iconSize: [0, 0],
              iconAnchor: [0, 0]
            }));
          }
        } catch (e) {
          setPrefs((p: any) => ({
            ...p,
            [key]: { ...p[key], lat, lon }
          }));
        }
      };

      marker.on('dragend', (e: any) => {
        const { lat, lng } = e.target.getLatLng();
        updateLocation(lat, lng);
      });

      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        marker.setLatLng([lat, lng]);
        updateLocation(lat, lng);
      });

      setIsMapLoaded(true);
    };

    loadLeaflet();
  }, [isOpen, key]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: { dashboard: prefs } })
      });
      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi.");
        onSave();
        onClose();
      } else {
        throw new Error();
      }
    } catch (e) {
      toast.error("Ayarlar kaydedilirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/10 animate-in zoom-in-95 duration-300">
        <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50 dark:bg-white/5">
          <div className="flex items-center gap-3">
            <div className={clsx("p-3 rounded-2xl", isWeather ? "bg-blue-500/10" : "bg-emerald-500/10")}>
              {isWeather ? <CloudSun className="w-6 h-6 text-blue-500" /> : <Car className="w-6 h-6 text-emerald-500" />}
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white italic uppercase tracking-tight">
                {isWeather ? "Hava Durumu Ayarları" : "Trafik Verisi Ayarları"}
              </h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Kişiselleştirilmiş Widget Tercihleri</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden h-[600px]">
          <div className="w-full lg:w-80 p-8 border-r border-slate-100 dark:border-white/5 space-y-8 bg-slate-50/50 dark:bg-black/20 overflow-y-auto">
            
            <div className="space-y-4">
               {/* Search Bar */}
               <div className="space-y-2">
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Konum Ara</p>
                  <div className="relative group">
                    <input 
                      type="text" 
                      placeholder="Şehir, ilçe veya mahalle..."
                      className="w-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 pr-10 text-[12px] font-medium focus:ring-2 focus:ring-indigo-500 transition-all"
                      onKeyDown={async (e: any) => {
                        if (e.key === 'Enter') {
                          const query = e.target.value;
                          if (!query) return;
                          setLoading(true);
                          try {
                            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
                            const data = await res.json();
                            if (data && data.length > 0) {
                              setSearchResults(data);
                              if (data.length === 1) {
                                handleSelectLocation(data[0]);
                              }
                            } else {
                              toast.error("Konum bulunamadı");
                              setSearchResults([]);
                            }
                          } catch (err) {
                            toast.error("Arama yapılamadı");
                          } finally {
                            setLoading(false);
                          }
                        }
                      }}
                    />
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    
                    {/* Search Results List */}
                    {searchResults.length > 1 && (
                      <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl shadow-2xl z-[50] max-h-48 overflow-y-auto no-scrollbar">
                        {searchResults.map((loc: any, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => handleSelectLocation(loc)}
                            className="w-full text-left px-4 py-3 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-white/5 border-b border-slate-100 dark:border-white/5 last:border-0 transition-colors flex flex-col gap-0.5"
                          >
                            <span className="font-black text-slate-900 dark:text-white uppercase italic">{loc.display_name.split(',')[0]}</span>
                            <span className="text-[9px] text-slate-400 truncate">{loc.display_name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
               </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/5">
                  <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 italic">
                    {isWeather ? <CloudSun className="w-4 h-4 text-blue-500" /> : <Car className="w-4 h-4 text-emerald-500" />}
                    {isWeather ? "Hava Durumu" : "Trafik Verisi"}
                  </h3>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={prefs[key]?.enabled} onChange={(e) => setPrefs({...prefs, [key]: {...prefs[key], enabled: e.target.checked}})} className="sr-only peer" />
                    <div className={clsx(
                      "w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600",
                      isWeather ? "peer-checked:bg-blue-600" : "peer-checked:bg-emerald-600"
                    )}></div>
                  </label>
                </div>

                {isWeather && (
                  <>
                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/5">
                      <div className="flex flex-col">
                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 italic">
                          🕌 Namaz Vakitleri
                        </h3>
                        <p className="text-[8px] text-slate-400 uppercase font-bold mt-0.5">Vakitleri Göster</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={prefs[key]?.prayerTimesEnabled} onChange={(e) => setPrefs({...prefs, [key]: {...prefs[key], prayerTimesEnabled: e.target.checked}})} className="sr-only peer" />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/5">
                      <div className="flex flex-col">
                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 italic">
                          🌙 Ramazan Modu
                        </h3>
                        <p className="text-[8px] text-slate-400 uppercase font-bold mt-0.5">İftar & Sahur Vurgusu</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={prefs[key]?.ramadanModeEnabled} onChange={(e) => setPrefs({...prefs, [key]: {...prefs[key], ramadanModeEnabled: e.target.checked}})} className="sr-only peer" />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-amber-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-white/5">
                      <div className="flex flex-col">
                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 italic">
                          📅 Tatil Takvimi
                        </h3>
                        <p className="text-[8px] text-slate-400 uppercase font-bold mt-0.5">Önemli Günleri Göster</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" checked={prefs[key]?.holidayEnabled} onChange={(e) => setPrefs({...prefs, [key]: {...prefs[key], holidayEnabled: e.target.checked}})} className="sr-only peer" />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-rose-600"></div>
                      </label>
                    </div>
                  </>
                )}
                
                <div className="bg-white dark:bg-white/5 p-4 rounded-2xl border border-slate-100 dark:border-white/5">
                  <p className="text-[9px] font-bold text-slate-400 uppercase mb-2">Seçili Konum</p>
                  <p className="text-[12px] font-black italic text-slate-900 dark:text-white truncate">{prefs[key]?.location || "Konum seçilmedi"}</p>
                  <p className="text-[8px] text-slate-400 mt-1 font-mono">{prefs[key]?.lat?.toFixed(4)}, {prefs[key]?.lon?.toFixed(4)}</p>
                </div>

               {!isWeather && (
                 <p className="text-[9px] text-slate-400 font-medium leading-relaxed italic">
                   Trafik verisi şu an için sadece **İstanbul** ve **İzmit** lokasyonları için sunulabilmektedir. Diğer yerler için İstanbul verisi gösterilir.
                 </p>
               )}
            </div>

            <div className="pt-4">
              <button 
                onClick={handleSave}
                disabled={loading}
                className={clsx(
                  "w-full py-4 disabled:opacity-50 text-white rounded-2xl text-[12px] font-black uppercase italic tracking-widest shadow-xl transition-all flex items-center justify-center gap-3",
                  isWeather ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20" : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
                )}
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                AYARLARI KAYDET
              </button>
            </div>
          </div>

          <div className="flex-1 relative bg-slate-200 dark:bg-slate-800">
             {!isMapLoaded && (
               <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
                  <p className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Harita Yükleniyor...</p>
               </div>
             )}
             <div id="settings-map" className="w-full h-full z-0" />
             <div className="absolute top-4 left-4 z-10 pointer-events-none">
                <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-slate-100 dark:border-white/5">
                   <p className={clsx("text-[9px] font-black uppercase italic flex items-center gap-2", isWeather ? "text-blue-600" : "text-emerald-600")}>
                     <MapPin className="w-3 h-3" /> Konum Belirlemek İçin Haritaya Tıklayın
                   </p>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── CUSTOM LEAFLET ROUTE MAP ─── */
function TrafficRouteMap({ 
  coordinates, 
  startLoc, 
  endLoc, 
  trafficPercentage,
  duration,
  announcements = []
}: { 
  coordinates: [number, number][], 
  startLoc: [number, number], 
  endLoc: [number, number], 
  trafficPercentage: number,
  duration: number,
  announcements?: any[]
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = () => {
      const L = (window as any).L;
      if (!L) return;

      if (mapInstance.current) {
        mapInstance.current.remove();
      }

      // Initialize map
      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false
      });
      mapInstance.current = map;

      // Dark Mode Tile Layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(map);

      // Yandex Live Traffic Overlay Layer (Red/Yellow/Green congestion flows)
      L.tileLayer('https://core-jams-rdr-struct.maps.yandex.net/1.1/tiles?l=trf&x={x}&y={y}&z={z}', {
        maxZoom: 19,
        opacity: 0.75,
        transparent: true
      }).addTo(map);

      // Start and End custom HTML icons
      const startIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="w-6 h-6 bg-indigo-600 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-2xl">B</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      const endIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="w-6 h-6 bg-rose-600 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black text-white shadow-2xl">H</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      L.marker(startLoc, { icon: startIcon }).addTo(map);
      L.marker(endLoc, { icon: endIcon }).addTo(map);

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

      // Color coding short segments based on real live data and local coordinate deterministic traffic density
      const totalPoints = coordinates.length;
      const segmentSize = 6;

      for (let i = 0; i < totalPoints - 1; i += segmentSize - 1) {
        const chunk = coordinates.slice(i, i + segmentSize);
        if (chunk.length < 2) continue;

        // Determine traffic state from midpoint coordinate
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

        let color = '#1e40af'; // Koyu Lacivert (Açık/Akıcı)

        if (matchedIncident) {
          const type = matchedIncident.type.toLowerCase();
          const desc = matchedIncident.desc.toLowerCase();
          if (type.includes("çalışma") || type.includes("bakım") || desc.includes("çalışma") || desc.includes("şerit daralt")) {
            color = '#a855f7'; // Purple (Yol Çalışması)
          } else if (type.includes("kaza") || desc.includes("kaza") || desc.includes("hasarlı")) {
            color = '#ec4899'; // Pink/Magenta (Kaza)
          } else {
            color = '#ef4444'; // Red (Yoğunluk)
          }
        } else {
          // Spatial traffic bottlenecks list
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
            color = '#ef4444'; // Kırmızı (Kilit)
          } else if (minDistance <= outerRadius) {
            color = '#f59e0b'; // Turuncu (Yoğun)
          }
        }

        L.polyline(chunk, { color, weight: 8, opacity: 0.95 }).addTo(map);
      }

      // Draw active incident markers on the map if the route passes close to them
      activeIncidents.forEach(inc => {
        // Find if any route coordinate is close to this incident
        const isNearRoute = coordinates.some(coords => {
          const dist = Math.sqrt(Math.pow(coords[0] - inc.lat, 2) + Math.pow(coords[1] - inc.lon, 2));
          return dist < 0.018;
        });

        if (isNearRoute) {
          const isWork = inc.type.toLowerCase().includes("çalışma") || inc.desc.toLowerCase().includes("çalışma") || inc.desc.toLowerCase().includes("şerit daralt");
          const isAccident = inc.type.toLowerCase().includes("kaza") || inc.desc.toLowerCase().includes("kaza") || inc.desc.toLowerCase().includes("hasarlı");
          const emoji = isWork ? "🚧" : isAccident ? "💥" : "⚠️";
          const bgColor = isWork ? "bg-purple-600" : isAccident ? "bg-pink-600" : "bg-rose-600";
          
          const incidentIcon = L.divIcon({
            className: 'custom-incident-icon',
            html: `<div class="w-8 h-8 ${bgColor} rounded-full border-2 border-white flex items-center justify-center text-sm shadow-2xl animate-bounce" title="${inc.desc}">${emoji}</div>`,
            iconSize: [32, 32],
            iconAnchor: [16, 16]
          });
          
          L.marker([inc.lat, inc.lon], { icon: incidentIcon }).addTo(map)
            .bindPopup(`<div class="text-xs font-black p-1 text-slate-800">${inc.desc}</div>`);
        }
      });

      // Keep orangeStart and redStart for downstream calculations (like stage weights)
      let orangeStart = Math.floor(totalPoints * 0.45);
      let redStart = Math.floor(totalPoints * 0.75);
      if (trafficPercentage > 75) {
        orangeStart = Math.floor(totalPoints * 0.20);
        redStart = Math.floor(totalPoints * 0.45);
      } else if (trafficPercentage < 30) {
        orangeStart = Math.floor(totalPoints * 0.80);
        redStart = totalPoints;
      }

      // Calculate 3 stages/segments and draw labels
      const segmentCount = 3;
      const ptsPerSegment = Math.floor(totalPoints / segmentCount);

      if (ptsPerSegment > 0 && duration > 0) {
        // Calculate point weights based on spatial bottleneck traffic model
        const weights = coordinates.map((coords) => {
          const lat = coords[0];
          const lon = coords[1];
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
            if (type.includes("kaza") || desc.includes("kaza")) return 6.0;
            return 4.5;
          }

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

          if (minDistance <= impactRadius) return 4.5; // Red weight
          if (minDistance <= outerRadius) return 2.2;  // Orange weight
          return 1.0;                                   // Blue weight
        });

        // Sum weights for each of the 3 segments
        let w1 = 0, w2 = 0, w3 = 0;
        for (let i = 0; i < totalPoints; i++) {
          if (i < ptsPerSegment) w1 += weights[i];
          else if (i < ptsPerSegment * 2) w2 += weights[i];
          else w3 += weights[i];
        }

        const totalW = w1 + w2 + w3;
        
        // Distribute total duration proportionally
        const d1 = Math.max(1, Math.round(duration * (w1 / totalW)));
        const d2 = Math.max(1, Math.round(duration * (w2 / totalW)));
        const d3 = Math.max(1, duration - d1 - d2);

        // Find midpoints of the 3 segments
        const mid1 = coordinates[Math.floor(ptsPerSegment / 2)];
        const mid2 = coordinates[Math.floor(ptsPerSegment * 1.5)];
        const mid3 = coordinates[Math.floor(ptsPerSegment * 2.5)];

        const distPerStage = distance ? (distance / 3).toFixed(1) : 0;
        const stages = [
          { label: "1", dur: d1, coords: mid1, dotColor: "bg-blue-500", dist: distPerStage },
          { label: "2", dur: d2, coords: mid2, dotColor: "bg-amber-500", dist: distPerStage },
          { label: "3", dur: d3, coords: mid3, dotColor: "bg-rose-500", dist: distPerStage }
        ];

        stages.forEach((stg) => {
          if (!stg.coords) return;
          const labelIcon = L.divIcon({
            className: 'custom-segment-label-icon',
            html: `
              <div class="flex flex-col items-center select-none" style="pointer-events: none;">
                <div class="bg-slate-900/90 border border-white/10 text-white rounded-2xl px-3.5 py-2 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span class="w-2 h-2 rounded-full ${stg.dotColor} animate-ping"></span>
                  <div class="flex flex-col items-start leading-none text-left">
                    <span class="text-[12px] font-black text-slate-300 mr-2">${stg.label}</span>
                  </div>
                  <div class="flex flex-col items-start leading-none text-left">
                    <span class="text-[12px] font-black italic whitespace-nowrap text-indigo-200">${stg.dur} dk</span>
                    <span class="text-[10px] font-bold text-emerald-400 mt-1">${stg.dist} km</span>
                  </div>
                </div>
                <div class="w-px h-2 bg-white/20"></div>
                <div class="w-1 h-1 bg-white rounded-full shadow"></div>
              </div>
            `,
            iconSize: [140, 52],
            iconAnchor: [70, 52]
          });
          L.marker(stg.coords, { icon: labelIcon, interactive: false }).addTo(map);
        });
      }
            // Auto fit bounds
      const bounds = L.latLngBounds(coordinates);
      map.fitBounds(bounds, { padding: [50, 50] });

      // Fix Leaflet grey tiles/zero size container bug
      setTimeout(() => {
        map.invalidateSize();
      }, 250);
    };

    const L = (window as any).L;
    if (!L) {
      if (!document.getElementById("leaflet-css-link")) {
        const link = document.createElement("link");
        link.id = "leaflet-css-link";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      let script = document.getElementById("leaflet-js-script") as HTMLScriptElement;
      if (!script) {
        script = document.createElement("script");
        script.id = "leaflet-js-script";
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => {
          setTimeout(initMap, 100);
        };
        document.body.appendChild(script);
      } else {
        script.addEventListener("load", () => {
          setTimeout(initMap, 100);
        });
      }
    } else {
      initMap();
    }

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, [coordinates, startLoc, endLoc, trafficPercentage, announcements]);

  return (
    <div 
      ref={mapRef} 
      className="w-full h-full absolute inset-0 z-0 bg-slate-950" 
      style={{ width: '100%', height: '100%', minHeight: '300px' }} 
    />
  );
}



