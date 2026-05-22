const fs = require('fs');

const path = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/WidgetModalPanels.tsx';

if (fs.existsSync(path)) {
  let content = fs.readFileSync(path, 'utf8');

  // 1. Declare state inside TrafficRoutePlanner
  const stateSearch = `  const [selectedEnd, setSelectedEnd] = useState<any>(null);`;
  const stateReplacement = `  const [selectedEnd, setSelectedEnd] = useState<any>(null);
  const [preferredCrossing, setPreferredCrossing] = useState<"none" | "avrasya" | "15temmuz" | "fsm">("none");`;

  if (content.includes(stateSearch)) {
    content = content.replace(stateSearch, stateReplacement);
    console.log('Successfully added preferredCrossing state');
  } else {
    console.log('Could not find stateSearch in WidgetModalPanels.tsx');
  }

  // 2. Update resetRoute
  const resetSearch = `  const resetRoute = () => {
    setStartQuery("");
    setEndQuery("");
    setSelectedStart(null);
    setSelectedEnd(null);
    setRouteDetails(null);
    setMapUrl("");
  };`;

  const resetReplacement = `  const resetRoute = () => {
    setStartQuery("");
    setEndQuery("");
    setSelectedStart(null);
    setSelectedEnd(null);
    setRouteDetails(null);
    setMapUrl("");
    setPreferredCrossing("none");
  };`;

  if (content.includes(resetSearch)) {
    content = content.replace(resetSearch, resetReplacement);
    console.log('Successfully updated resetRoute');
  } else {
    // Try normalized newlines
    const normContent = content.replace(/\r\n/g, '\n');
    const normSearch = resetSearch.replace(/\r\n/g, '\n');
    const normReplacement = resetReplacement.replace(/\r\n/g, '\n');
    if (normContent.includes(normSearch)) {
      content = normContent.replace(normSearch, normReplacement);
      console.log('Successfully updated resetRoute (normalized)');
    } else {
      console.log('Could not find resetSearch in WidgetModalPanels.tsx');
    }
  }

  // 3. Update calculateRoute function to support waypoint injection and advanced crossing detection
  const oldCalculateRoute = `  const calculateRoute = async () => {
    if (!selectedStart || !selectedEnd) return;
    const lat1 = parseFloat(selectedStart.lat);
    const lon1 = parseFloat(selectedStart.lon);
    const lat2 = parseFloat(selectedEnd.lat);
    const lon2 = parseFloat(selectedEnd.lon);

    setLoading(true);
    
    let coordinates: [number, number][] = [];
    let distance = 0;
    let duration = 0;
    let fetchedSuccessfully = false;

    try {
      const res = await fetch(\`https://router.project-osrm.org/route/v1/driving/\${lon1},\${lat1};\${lon2},\${lat2}?overview=full&geometries=geojson\`);
      if (res.ok) {
        const routeData = await res.json();
        if (routeData.routes && routeData.routes.length > 0) {
          const route = routeData.routes[0];
          coordinates = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);
          distance = route.distance / 1000;
          duration = Math.round(route.duration / 60);
          fetchedSuccessfully = true;
        }
      }
    } catch (err) {
      console.warn("OSRM fetch failed, using fallback:", err);
    }

    if (!fetchedSuccessfully) {
      // Haversine fallback
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      distance = R * c * 1.25;

      const trafficPercentage = data?.percentage || 35;
      const baseSpeed = 65;
      const speed = Math.max(12, baseSpeed * (1 - (trafficPercentage / 130)));
      duration = Math.round((distance / speed) * 60);
      coordinates = [[lat1, lon1], [lat2, lon2]];
    }

    const fuelCost = Math.round(distance * 0.08 * 44.5);
    const co2 = parseFloat((distance * 0.12).toFixed(1));

    const crossesSides = (lon1 < 29.035 !== lon2 < 29.035);
    let tollName = "";
    let tollCost = 0;

    if (crossesSides) {
      // Find the actual crossing latitude by checking the coordinate closest to Bosphorus longitude (29.04)
      let crossingLat = (lat1 + lat2) / 2;
      if (coordinates && coordinates.length > 2) {
        let minDiff = 999;
        for (const c of coordinates) {
          const diff = Math.abs(c[1] - 29.04);
          if (diff < minDiff) {
            minDiff = diff;
            crossingLat = c[0];
          }
        }
      }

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
    }`;

  const newCalculateRoute = `  const calculateRoute = async () => {
    if (!selectedStart || !selectedEnd) return;
    const lat1 = parseFloat(selectedStart.lat);
    const lon1 = parseFloat(selectedStart.lon);
    const lat2 = parseFloat(selectedEnd.lat);
    const lon2 = parseFloat(selectedEnd.lon);

    setLoading(true);
    
    let coordinates: [number, number][] = [];
    let distance = 0;
    let duration = 0;
    let fetchedSuccessfully = false;

    // Waypoint coordinate injection to force crossing choice
    let viaStr = "";
    if (preferredCrossing === "avrasya") {
      viaStr = "29.020,41.003;"; // Inside Avrasya Tunnel
    } else if (preferredCrossing === "15temmuz") {
      viaStr = "29.034,41.046;"; // On 15 Temmuz Bridge
    } else if (preferredCrossing === "fsm") {
      viaStr = "29.062,41.091;"; // On FSM Bridge
    }

    try {
      const url = \`https://router.project-osrm.org/route/v1/driving/\${lon1},\${lat1};\${viaStr}\${lon2},\${lat2}?overview=full&geometries=geojson\`;
      const res = await fetch(url);
      if (res.ok) {
        const routeData = await res.json();
        if (routeData.routes && routeData.routes.length > 0) {
          const route = routeData.routes[0];
          coordinates = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);
          distance = route.distance / 1000;
          duration = Math.round(route.duration / 60);
          fetchedSuccessfully = true;
        }
      }
    } catch (err) {
      console.warn("OSRM fetch failed, using fallback:", err);
    }

    if (!fetchedSuccessfully) {
      // Haversine fallback
      const R = 6371;
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = 
        Math.sin(dLat/2) * Math.sin(dLat/2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
        Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      distance = R * c * 1.25;

      const trafficPercentage = data?.percentage || 35;
      const baseSpeed = 65;
      const speed = Math.max(12, baseSpeed * (1 - (trafficPercentage / 130)));
      duration = Math.round((distance / speed) * 60);
      coordinates = [[lat1, lon1], [lat2, lon2]];
    }

    const fuelCost = Math.round(distance * 0.08 * 44.5);
    const co2 = parseFloat((distance * 0.12).toFixed(1));

    // Dynamic Bosphorus crossing detection directly from calculated coordinates
    let crossesBosphorus = false;
    let crossingLat = (lat1 + lat2) / 2;

    if (coordinates && coordinates.length > 2) {
      // Check if consecutive segments cross Bosphorus longitude (approx 29.035)
      for (let i = 0; i < coordinates.length - 1; i++) {
        const lonA = coordinates[i][1];
        const lonB = coordinates[i+1][1];
        if ((lonA < 29.035 && lonB >= 29.035) || (lonA >= 29.035 && lonB < 29.035)) {
          crossesBosphorus = true;
          crossingLat = coordinates[i][0];
          break;
        }
      }
    } else {
      crossesBosphorus = (lon1 < 29.035 !== lon2 < 29.035);
    }

    let tollName = "";
    let tollCost = 0;

    if (crossesBosphorus) {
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
    }`;

  const normContent = content.replace(/\r\n/g, '\n');
  const normOldCalc = oldCalculateRoute.replace(/\r\n/g, '\n');
  const normNewCalc = newCalculateRoute.replace(/\r\n/g, '\n');

  if (normContent.includes(normOldCalc)) {
    content = normContent.replace(normOldCalc, normNewCalc);
    console.log('Successfully updated calculateRoute function');
  } else {
    console.log('Could not find oldCalculateRoute block in WidgetModalPanels.tsx');
  }

  // 4. Inject preferredCrossing UI block before the action buttons
  const buttonsSearch = `        <div className="flex gap-2 pt-2">`;
  const buttonsReplacement = `        {/* Bosphorus Crossing Preference Selector */}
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

        <div className="flex gap-2 pt-2">`;

  const normContent2 = content.replace(/\r\n/g, '\n');
  if (normContent2.includes(buttonsSearch)) {
    content = normContent2.replace(buttonsSearch, buttonsReplacement);
    console.log('Successfully added bridge/crossing selector UI');
  } else {
    console.log('Could not find buttonsSearch block in WidgetModalPanels.tsx');
  }

  fs.writeFileSync(path, content, 'utf8');
} else {
  console.log('WidgetModalPanels.tsx not found');
}
