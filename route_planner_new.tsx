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
  const [savedRoutes, setSavedRoutes] = useState([]);
  const [alarmSetup, setAlarmSetup] = useState(null);
  const [alarmTarget, setAlarmTarget] = useState(30);
  const [alarmStart, setAlarmStart] = useState("08:00");
  const [alarmEnd, setAlarmEnd] = useState("10:00");

  useEffect(() => {
    try {
      const routes = JSON.parse(localStorage.getItem(`saved_routes_${userEmail}`) || "[]");
      setSavedRoutes(routes);
    } catch(e){}
  }, [userEmail]);

  const saveCurrentRoute = () => {
    if (!routeDetails || !selectedStart || !selectedEnd) return;
    if (savedRoutes.length >= 3) {
      alert("En fazla 3 rota kaydedebilirsiniz!");
      return;
    }
    const newRoute = {
      id: Date.now().toString(),
      name: `${selectedStart.name} ➔ ${selectedEnd.name}`,
      startName: selectedStart.name,
      endName: selectedEnd.name,
      startCoords: selectedStart,
      endCoords: selectedEnd,
      distance: routeDetails.distance,
      duration: routeDetails.duration,
      preferredCrossing
    };
    const updated = [...savedRoutes, newRoute];
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
  };

  const deleteRoute = (id) => {
    const updated = savedRoutes.filter(r => r.id !== id);
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
  };

  const deleteAlarm = (id) => {
    const updated = savedRoutes.map(r => r.id === id ? { ...r, alarm: undefined } : r);
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
  };

  const saveAlarm = (routeId) => {
    const totalAlarms = savedRoutes.filter(r => r.alarm).length;
    const existingAlarm = savedRoutes.find(r => r.id === routeId)?.alarm;
    if (!existingAlarm && totalAlarms >= 3) {
      alert("En fazla 3 alarm kurabilirsiniz!");
      return;
    }
    const [h1, m1] = alarmStart.split(":").map(Number);
    const [h2, m2] = alarmEnd.split(":").map(Number);
    let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (diff < 0) diff += 24 * 60;
    if (diff > 3 * 60) {
      alert("Alarm süresi en fazla 3 saat olabilir!");
      return;
    }
    const now = new Date();
    let endDT = new Date();
    endDT.setHours(h2, m2, 0, 0);
    if (diff < 0 && now.getHours() > h2) endDT.setDate(endDT.getDate() + 1);
    if (now.getTime() > endDT.getTime()) endDT.setDate(endDT.getDate() + 1);

    const updated = savedRoutes.map(r => {
      if (r.id === routeId) {
        return {
          ...r,
          alarm: {
            targetDuration: alarmTarget,
            durationMinutes: diff,
            startTime: alarmStart,
            endTime: alarmEnd,
            options: { alternativeCrossingTimes: true, activeTimeWindow: true, peakDensityTrendAnalysis: false },
            createdAt: Date.now(),
            expiresAt: endDT.getTime(),
            notifiedCount: 0,
            soundEnabled: true
          }
        };
      }
      return r;
    });
    setSavedRoutes(updated);
    localStorage.setItem(`saved_routes_${userEmail}`, JSON.stringify(updated));
    setAlarmSetup(null);
  };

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
  
        {savedRoutes.length > 0 && (
          <div className="bg-gradient-to-br from-indigo-950/40 to-slate-900 border border-indigo-500/20 rounded-2xl p-4 space-y-3 mt-4">
            <div className="flex items-center gap-2 pb-2 border-b border-white/5">
              <Save className="w-4 h-4 text-emerald-400" />
              <h3 className="text-[11px] font-black text-emerald-400 uppercase tracking-widest">KAYDEDİLMİŞ ROTALAR & ALARMLAR</h3>
            </div>
            <div className="space-y-3">
              {savedRoutes.map(r => (
                <div key={r.id} className="bg-white/5 p-3 rounded-xl border border-white/5 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <span className="text-[12px] font-bold text-white truncate pr-2 flex-1">{r.name}</span>
                    <div className="flex gap-2 shrink-0">
                      {r.alarm ? (
                        <button onClick={() => deleteAlarm(r.id)} className="p-1.5 bg-rose-500/20 text-rose-400 rounded-lg hover:bg-rose-500/40 transition-colors">
                          <Bell className="w-4 h-4" />
                        </button>
                      ) : (
                        <button onClick={() => { setAlarmSetup(r.id); setAlarmTarget(r.duration - 5); }} className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg hover:bg-indigo-500/40 transition-colors">
                          <Bell className="w-4 h-4" />
                        </button>
                      )}
                      <button onClick={() => deleteRoute(r.id)} className="p-1.5 bg-slate-500/20 text-slate-400 rounded-lg hover:bg-rose-500/40 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-medium">
                    <span>Norm: {r.duration} dk</span>
                    {r.alarm && <span className="text-emerald-400 flex items-center gap-1"><Check className="w-3 h-3"/> Hedef: {r.alarm.targetDuration} dk ({r.alarm.startTime}-{r.alarm.endTime})</span>}
                  </div>
                  {alarmSetup === r.id && (
                    <div className="mt-2 p-3 bg-slate-900 rounded-lg border border-indigo-500/30 flex flex-col gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[9px] text-slate-400 uppercase font-bold">Hedef Süre (dk)</label>
                          <input type="number" value={alarmTarget} onChange={e => setAlarmTarget(Number(e.target.value))} className="w-full bg-white/5 p-2 rounded-lg text-white text-[11px] mt-1" />
                        </div>
                        <div>
                          <label className="text-[9px] text-slate-400 uppercase font-bold">Başlangıç</label>
                          <input type="time" value={alarmStart} onChange={e => setAlarmStart(e.target.value)} className="w-full bg-white/5 p-2 rounded-lg text-white text-[11px] mt-1" />
                        </div>
                        <div className="col-span-2">
                          <label className="text-[9px] text-slate-400 uppercase font-bold">Bitiş (Maks 3 Saat)</label>
                          <input type="time" value={alarmEnd} onChange={e => setAlarmEnd(e.target.value)} className="w-full bg-white/5 p-2 rounded-lg text-white text-[11px] mt-1" />
                        </div>
                      </div>
                      <div className="flex gap-2 mt-1">
                        <button onClick={() => saveAlarm(r.id)} className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-[10px] font-black uppercase">Kur</button>
                        <button onClick={() => setAlarmSetup(null)} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-[10px] font-black uppercase">İptal</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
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
              <span className="text-[8px] text-slate-500 font-bold uppercase block mb-1">CO₂ Salınımı</span>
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
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">🗺️ GÜZERGAH TRAFİK DAĞILIMI VE LEJANDI</span>
                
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


