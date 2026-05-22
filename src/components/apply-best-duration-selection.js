const fs = require('fs');

const path = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/WidgetModalPanels.tsx';

if (fs.existsSync(path)) {
  let content = fs.readFileSync(path, 'utf8');

  // Let's find the old calculateRoute block.
  // We can target the string from 'const calculateRoute = async () => {' up to 'setLoading(false);\n  };'
  const startKeyword = '  const calculateRoute = async () => {';
  const endKeyword = '    setMapUrl(`leaflet-route://${lat1},${lon1}~${lat2},${lon2}`);\n    setLoading(false);\n  };';

  const startIdx = content.indexOf(startKeyword);
  if (startIdx === -1) {
    console.log('Could not find start of calculateRoute');
    process.exit(1);
  }

  // Find endIdx matching the specific end keyword
  // Let's normalize newlines to make sure it matches reliably
  const normContent = content.replace(/\r\n/g, '\n');
  const normStartKeyword = startKeyword;
  const normEndKeyword = '    setMapUrl(`leaflet-route://${lat1},${lon1}~${lat2},${lon2}`);\n    setLoading(false);\n  }';

  const normStartIdx = normContent.indexOf(normStartKeyword);
  const normEndIdx = normContent.indexOf(normEndKeyword, normStartIdx);

  if (normStartIdx !== -1 && normEndIdx !== -1) {
    const endPos = normEndIdx + normEndKeyword.length;
    const beforePart = normContent.substring(0, normStartIdx);
    const afterPart = normContent.substring(endPos);

    const newCalculateRoute = `  const calculateRoute = async () => {
    if (!selectedStart || !selectedEnd) return;
    const lat1 = parseFloat(selectedStart.lat);
    const lon1 = parseFloat(selectedStart.lon);
    const lat2 = parseFloat(selectedEnd.lat);
    const lon2 = parseFloat(selectedEnd.lon);

    setLoading(true);
    const trafficPercentage = data?.percentage || 35;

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

    // Helper function to fetch OSRM route and calculate duration with simulated traffic
    const fetchRoute = async (via: string) => {
      try {
        const url = \`https://router.project-osrm.org/route/v1/driving/\${lon1},\${lat1};\${via}\${lon2},\${lat2}?overview=full&geometries=geojson\`;
        const res = await fetch(url);
        if (res.ok) {
          const routeData = await res.json();
          if (routeData.routes && routeData.routes.length > 0) {
            const route = routeData.routes[0];
            const coords = route.geometry.coordinates.map((c: any) => [c[1], c[0]]);
            const dist = route.distance / 1000;
            
            // Calculate segment-based duration considering traffic color states
            let totalDuration = 0;
            const segmentSize = 6;
            for (let i = 0; i < coords.length - 1; i += segmentSize - 1) {
              const chunk = coords.slice(i, i + segmentSize);
              if (chunk.length < 2) continue;
              const midPoint = chunk[Math.floor(chunk.length / 2)];
              const lat = midPoint[0];
              const lon = midPoint[1];
              
              const val = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233) * 43758.5453) % 100;
              let redTh = 100 - (trafficPercentage * 0.4);
              let orangeTh = redTh - (trafficPercentage * 0.5);
              
              let speed = 70; // Blue (Açık)
              if (val > redTh) {
                speed = 12; // Red (Kilit)
              } else if (val > orangeTh) {
                speed = 30; // Orange (Yoğun)
              }
              
              const segDist = dist * (chunk.length / coords.length);
              totalDuration += (segDist / speed) * 60;
            }
            
            return {
              coordinates: coords,
              distance: dist,
              duration: Math.round(totalDuration || (route.duration / 60))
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

    // Calculate exact traffic segment distribution
    let countBlue = 0;
    let countOrange = 0;
    let countRed = 0;
    const segmentSize = 6;
    const currentTrafficPercentage = trafficPercentage;

    for (let i = 0; i < coordinates.length - 1; i += segmentSize - 1) {
      const chunk = coordinates.slice(i, i + segmentSize);
      if (chunk.length < 2) continue;
      const midPoint = chunk[Math.floor(chunk.length / 2)];
      const lat = midPoint[0];
      const lon = midPoint[1];
      
      const val = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233) * 43758.5453) % 100;
      let redTh = 100 - (currentTrafficPercentage * 0.4);
      let orangeTh = redTh - (currentTrafficPercentage * 0.5);
      
      if (val > redTh) {
        countRed++;
      } else if (val > orangeTh) {
        countOrange++;
      } else {
        countBlue++;
      }
    }
    
    const totalSegs = countBlue + countOrange + countRed || 1;
    const bluePct = Math.round((countBlue / totalSegs) * 100);
    const orangePct = Math.round((countOrange / totalSegs) * 100);
    const redPct = 100 - bluePct - orangePct;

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
      bluePct,
      orangePct,
      redPct
    });

    setMapUrl(\`leaflet-route://\${lat1},\${lon1}~\${lat2},\${lon2}\`);
    setLoading(false);
  }`;

    const newContent = beforePart + newCalculateRoute + afterPart;
    fs.writeFileSync(path, newContent, 'utf8');
    console.log('Successfully rewrote calculateRoute in WidgetModalPanels.tsx');
  } else {
    console.log('Could not parse calculateRoute bounds in WidgetModalPanels.tsx');
  }
} else {
  console.log('WidgetModalPanels.tsx not found');
}
