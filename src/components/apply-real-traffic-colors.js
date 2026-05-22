const fs = require('fs');

const panelPath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/WidgetModalPanels.tsx';
const widgetsPath = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/DashboardWidgets.tsx';

// 1. Update WidgetModalPanels.tsx
if (fs.existsSync(panelPath)) {
  let content = fs.readFileSync(panelPath, 'utf8');

  // Modify calculateRoute to add exact traffic percentage calculation
  const setRouteDetailsSearch = `    setRouteDetails({
      distance: parseFloat(distance.toFixed(1)),
      duration,
      fuelCost,
      tollCost,
      tollName,
      co2,
      startName: selectedStart.name,
      endName: selectedEnd.name,
      coordinates
    });`;

  const setRouteDetailsReplacement = `    // Calculate exact traffic segment distribution
    let countBlue = 0;
    let countOrange = 0;
    let countRed = 0;
    const segmentSize = 6;
    const currentTrafficPercentage = data?.percentage || 35;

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
    });`;

  if (content.includes(setRouteDetailsSearch)) {
    content = content.replace(setRouteDetailsSearch, setRouteDetailsReplacement);
    console.log('Successfully updated setRouteDetails in Panel');
  } else {
    console.log('Could not find setRouteDetailsSearch in WidgetModalPanels.tsx');
  }

  // Update Legend panel block to use the actual calculated route values
  const oldLegendBlock = `          {(() => {
            const ti = data?.percentage || 35;
            let green = 0;
            let orange = 0;
            let red = 0;
            
            if (ti > 75) {
              green = 20;
              orange = 40;
              red = 40;
            } else if (ti > 50) {
              green = 45;
              orange = 35;
              red = 20;
            } else if (ti > 30) {
              green = 70;
              orange = 20;
              red = 10;
            } else {
              green = 90;
              orange = 10;
              red = 0;
            }
            
            return (
              <div className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-2 text-left">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">🗺️ GÜZERGAH TRAFİK DAĞILIMI VE LEJANDI</span>
                
                {/* Multi-segment progress bar */}
                <div className="h-2 w-full rounded-full bg-slate-800 flex overflow-hidden">
                  <div style={{ width: \`\${green}%\` }} className="bg-blue-500 transition-all" title="Açık" />
                  <div style={{ width: \`\${orange}%\` }} className="bg-amber-500 transition-all" title="Yoğun" />
                  <div style={{ width: \`\${red}%\` }} className="bg-rose-500 transition-all" title="Kilit" />
                </div>
                
                {/* Legend Labels */}
                <div className="flex justify-between items-center text-[7.5px] font-bold text-slate-400">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>Açık (%\${green})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Yoğun (%\${orange})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>Kilit (%\${red})</span>
                  </div>
                </div>
              </div>
            );
          })()}`;

  const newLegendBlock = `          {(() => {
            const blue = routeDetails.bluePct !== undefined ? routeDetails.bluePct : 60;
            const orange = routeDetails.orangePct !== undefined ? routeDetails.orangePct : 30;
            const red = routeDetails.redPct !== undefined ? routeDetails.redPct : 10;
            
            return (
              <div className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-2 text-left">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-wider block">🗺️ GÜZERGAH TRAFİK DAĞILIMI VE LEJANDI</span>
                
                {/* Multi-segment progress bar */}
                <div className="h-2 w-full rounded-full bg-slate-800 flex overflow-hidden">
                  <div style={{ width: \`\${blue}%\` }} className="bg-blue-700 transition-all" title="Açık (Lacivert)" />
                  <div style={{ width: \`\${orange}%\` }} className="bg-amber-500 transition-all" title="Yoğun" />
                  <div style={{ width: \`\${red}%\` }} className="bg-rose-500 transition-all" title="Kilit" />
                </div>
                
                {/* Legend Labels */}
                <div className="flex justify-between items-center text-[7.5px] font-bold text-slate-400">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-700" />
                    <span>Açık (%\${blue})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    <span>Yoğun (%\${orange})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    <span>Kilit (%\${red})</span>
                  </div>
                </div>
              </div>
            );
          })()}`;

  const normContent = content.replace(/\r\n/g, '\n');
  const normOldLegend = oldLegendBlock.replace(/\r\n/g, '\n');
  const normNewLegend = newLegendBlock.replace(/\r\n/g, '\n');

  if (normContent.includes(normOldLegend)) {
    content = normContent.replace(normOldLegend, normNewLegend);
    console.log('Successfully updated Legend panel block');
  } else {
    console.log('Could not find oldLegendBlock in WidgetModalPanels.tsx');
  }

  fs.writeFileSync(panelPath, content, 'utf8');
}

// 2. Update DashboardWidgets.tsx
if (fs.existsSync(widgetsPath)) {
  let content = fs.readFileSync(widgetsPath, 'utf8');

  // Replace segment color coding lines
  const oldColorCoding = `      // Color coding segments based on current traffic density index
      const totalPoints = coordinates.length;
      let orangeStart = Math.floor(totalPoints * 0.45);
      let redStart = Math.floor(totalPoints * 0.75);

      if (trafficPercentage > 75) {
        orangeStart = Math.floor(totalPoints * 0.20);
        redStart = Math.floor(totalPoints * 0.45);
      } else if (trafficPercentage < 30) {
        orangeStart = Math.floor(totalPoints * 0.80);
        redStart = totalPoints;
      }

      const blueCoords = coordinates.slice(0, orangeStart + 1);
      const orangeCoords = coordinates.slice(orangeStart, redStart + 1);
      const redCoords = coordinates.slice(redStart);

      // Thicker lines (weight: 8) as requested!
      if (blueCoords.length > 1) {
        L.polyline(blueCoords, { color: '#3b82f6', weight: 8, opacity: 0.95 }).addTo(map);
      }
      if (orangeCoords.length > 1) {
        L.polyline(orangeCoords, { color: '#f59e0b', weight: 8, opacity: 0.95 }).addTo(map);
      }
      if (redCoords.length > 1) {
        L.polyline(redCoords, { color: '#f43f5e', weight: 8, opacity: 0.95 }).addTo(map);
      }`;

  const newColorCoding = `      // Color coding short segments based on local coordinate deterministic traffic density
      const totalPoints = coordinates.length;
      const segmentSize = 6;

      for (let i = 0; i < totalPoints - 1; i += segmentSize - 1) {
        const chunk = coordinates.slice(i, i + segmentSize);
        if (chunk.length < 2) continue;

        // Determine traffic state from midpoint coordinate
        const midPoint = chunk[Math.floor(chunk.length / 2)];
        const lat = midPoint[0];
        const lon = midPoint[1];

        // Seeded pseudo-random generator
        const val = Math.abs(Math.sin(lat * 12.9898 + lon * 78.233) * 43758.5453) % 100;
        let redTh = 100 - (trafficPercentage * 0.4);
        let orangeTh = redTh - (trafficPercentage * 0.5);

        let color = '#1e40af'; // Koyu Lacivert (Açık/Akıcı)
        if (val > redTh) {
          color = '#ef4444'; // Kırmızı (Kilit)
        } else if (val > orangeTh) {
          color = '#f59e0b'; // Turuncu (Yoğun)
        }

        L.polyline(chunk, { color, weight: 8, opacity: 0.95 }).addTo(map);
      }

      // Keep orangeStart and redStart for downstream calculations (like stage weights)
      let orangeStart = Math.floor(totalPoints * 0.45);
      let redStart = Math.floor(totalPoints * 0.75);
      if (trafficPercentage > 75) {
        orangeStart = Math.floor(totalPoints * 0.20);
        redStart = Math.floor(totalPoints * 0.45);
      } else if (trafficPercentage < 30) {
        orangeStart = Math.floor(totalPoints * 0.80);
        redStart = totalPoints;
      }`;

  const normContent = content.replace(/\r\n/g, '\n');
  const normOldColor = oldColorCoding.replace(/\r\n/g, '\n');
  const normNewColor = newColorCoding.replace(/\r\n/g, '\n');

  if (normContent.includes(normOldColor)) {
    content = normContent.replace(normOldColor, normNewColor);
    console.log('Successfully updated segmented traffic polyline renderer in Map');
  } else {
    console.log('Could not find oldColorCoding block in DashboardWidgets.tsx');
  }

  fs.writeFileSync(widgetsPath, content, 'utf8');
}
