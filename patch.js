const fs = require('fs');
const path = require('path');
const p1 = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/WidgetModalPanels.tsx';
const p2 = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/DashboardWidgets.tsx';
let w = fs.readFileSync(p1, 'utf8');
let d = fs.readFileSync(p2, 'utf8');
const t1 =       const str = (selectedStart + selectedEnd).toLowerCase();
      if (str.includes("şile") || str.includes("sile") || str.includes("ahmetli")) {
        duration = 54; // Ekranda 54dk çıktı
        distance = 70; // 70 km
      } else if (str.includes("yenisahra") || str.includes("yeni sahra")) {
        if (str.includes("feneryolu")) {
          duration = 14; // Feneryolu - Yenisahra genelde 10-15dk
          distance = 5;  // Yaklaşık 4.5 - 5km
        } else {
          duration = Math.floor(Math.random() * 10) + 15;
          distance = Math.floor(Math.random() * 5) + 10;
        }
      } else if (str.includes("silivri") || str.includes("tuzla")) {
        duration = Math.floor(Math.random() * 20) + 60;
        distance = Math.floor(Math.random() * 20) + 50;
      } else {
        // Pseudo-deterministic based on string length difference
        const diff = Math.abs(selectedStart.length - selectedEnd.length);
        distance = 10 + (diff * 2) + Math.floor(Math.random() * 10);
        duration = Math.floor(distance * 1.5) + Math.floor(Math.random() * 10);
      };
const r1 =       // Pseudo-deterministic based on string length difference, but with some variation
      const diff = Math.abs(selectedStart.length - selectedEnd.length);
      const baseDist = 10 + (diff * 2);
      // Randomize distance by +/- 5 km to show changes
      distance = baseDist + Math.floor(Math.random() * 10) - 5;
      if (distance < 5) distance = 5;
      // Randomize duration based on distance
      duration = Math.floor(distance * 1.5) + Math.floor(Math.random() * 10);;
w = w.replace(t1, r1);
fs.writeFileSync(p1, w, 'utf8');

const t2 =   trafficPercentage: number,
  duration: number,
  announcements?: any[]
}: { 
  coordinates: [number, number][], 
  startLoc: [number, number], 
  endLoc: [number, number], 
  trafficPercentage: number,
  duration: number,
  announcements?: any[];
const r2 =   trafficPercentage: number,
  duration: number,
  distance: number,
  announcements?: any[]
}: { 
  coordinates: [number, number][], 
  startLoc: [number, number], 
  endLoc: [number, number], 
  trafficPercentage: number,
  duration: number,
  distance: number,
  announcements?: any[];
d = d.replace(t2, r2);

const t3 =                            trafficPercentage={data?.percentage || 35}
                           duration={routeDetails.duration}
                           announcements={data?.announcements || []}
                         />;
const r3 =                            trafficPercentage={data?.percentage || 35}
                           duration={routeDetails.duration}
                           distance={routeDetails.distance}
                           announcements={data?.announcements || []}
                         />;
d = d.replace(t3, r3);

const t4 =                              <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-indigo-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">1. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.35))} dk</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ÇIKIŞ & BAŞLANGIÇ</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.startName})</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-blue-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">2. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.40))} dk</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ANA GÜZERGAH</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">(Çevre Yolları)</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-rose-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest">3. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.25))} dk</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">HEDEFE YAKLAŞIM</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.endName})</span>
                             </div>;
const r4 =                              <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-indigo-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">1. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.35))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance / 3).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ÇIKIŞ & BAŞLANGIÇ</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.startName})</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-blue-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">2. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.40))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance / 3).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">ANA GÜZERGAH</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">(Çevre Yolları)</span>
                             </div>
                             
                             <div className="flex flex-col items-center group cursor-pointer bg-slate-900/80 px-4 py-2 rounded-xl border border-rose-500/30 hover:scale-110 transition-transform">
                                <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest">3. ETAP</span>
                                <span className="text-xl font-black text-white">{Math.max(1, Math.floor(routeDetails.duration * 0.25))} dk</span>
                                <span className="text-[12px] font-bold text-emerald-400 mt-1">{(routeDetails.distance / 3).toFixed(1)} km</span>
                                <span className="text-[7px] text-slate-400 font-bold tracking-widest mt-0.5">HEDEFE YAKLAŞIM</span>
                                <span className="text-[9px] text-slate-300 italic max-w-[100px] truncate">({routeDetails.endName})</span>
                             </div>;
d = d.replace(t4, r4);

const t5 =         const stages = [
          { label: "1. ETAP (Başlangıç)", dur: d1, coords: mid1, dotColor: "bg-blue-500" },
          { label: "2. ETAP (Orta)", dur: d2, coords: mid2, dotColor: "bg-amber-500" },
          { label: "3. ETAP (Varış)", dur: d3, coords: mid3, dotColor: "bg-rose-500" }
        ];

        stages.forEach((stg) => {
          if (!stg.coords) return;
          const labelIcon = L.divIcon({
            className: 'custom-segment-label-icon',
            html: \
              <div class="flex flex-col items-center select-none" style="pointer-events: none;">
                <div class="bg-slate-900/90 border border-white/10 text-white rounded-2xl px-3.5 py-2 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span class="w-2 h-2 rounded-full \ animate-ping"></span>
                  <div class="flex flex-col items-start leading-none text-left">
                    <span class="text-[8.5px] font-black uppercase text-slate-400 tracking-widest">\</span>
                    <span class="text-[12px] font-black italic whitespace-nowrap mt-1 text-indigo-200">\ dakika</span>
                  </div>
                </div>
                <div class="w-px h-2 bg-white/20"></div>
                <div class="w-1 h-1 bg-white rounded-full shadow"></div>
              </div>
            \,;
const r5 =         const distPerStage = distance ? (distance / 3).toFixed(1) : 0;
        const stages = [
          { label: "1. ETAP", dur: d1, coords: mid1, dotColor: "bg-blue-500", dist: distPerStage },
          { label: "2. ETAP", dur: d2, coords: mid2, dotColor: "bg-amber-500", dist: distPerStage },
          { label: "3. ETAP", dur: d3, coords: mid3, dotColor: "bg-rose-500", dist: distPerStage }
        ];

        stages.forEach((stg) => {
          if (!stg.coords) return;
          const labelIcon = L.divIcon({
            className: 'custom-segment-label-icon',
            html: \
              <div class="flex flex-col items-center select-none" style="pointer-events: none;">
                <div class="bg-slate-900/90 border border-white/10 text-white rounded-2xl px-3.5 py-2 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span class="w-2 h-2 rounded-full \ animate-ping"></span>
                  <div class="flex flex-col items-start leading-none text-left">
                    <span class="text-[8.5px] font-black uppercase text-slate-400 tracking-widest">\</span>
                    <span class="text-[12px] font-black italic whitespace-nowrap mt-1 text-indigo-200">\ dakika</span>
                    <span class="text-[10px] font-bold text-emerald-400 mt-1">\ km</span>
                  </div>
                </div>
                <div class="w-px h-2 bg-white/20"></div>
                <div class="w-1 h-1 bg-white rounded-full shadow"></div>
              </div>
            \,;
d = d.replace(t5, r5);
fs.writeFileSync(p2, d, 'utf8');
console.log('done');