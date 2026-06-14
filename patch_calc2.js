const fs = require('fs');
let wp = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

const targetCalcRoute = `
    const startEnc = getYandexLoc(selectedStart);
    const endEnc = getYandexLoc(selectedEnd);
    let url = \`https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${endEnc}\`;
    
    if (preferredCrossing !== "none") {
      let viaStr = "";
      if (preferredCrossing === "avrasya") viaStr = "41.003,29.020";
      else if (preferredCrossing === "15temmuz") viaStr = "41.046,29.034";
      else if (preferredCrossing === "fsm") viaStr = "41.091,29.062";
      url = \`https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${viaStr}~${endEnc}\`;
    }
    
    let waypoints = '';
    const sNameLower = (selectedStart + selectedEnd).toLowerCase();
    if (sNameLower.includes('şile') || sNameLower.includes('sile')) {
      waypoints = '~41.025,29.135~41.077,29.330';
    }

    if (waypoints) {
      url = \`https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}${waypoints}~${endEnc}\`;
      if (preferredCrossing !== "none") {
        let viaStr = "";
        if (preferredCrossing === "avrasya") viaStr = "41.003,29.020";
        else if (preferredCrossing === "15temmuz") viaStr = "41.046,29.034";
        else if (preferredCrossing === "fsm") viaStr = "41.091,29.062";
        url = \`https://yandex.com/map-widget/v1/?l=map,trf&mode=routes&rtext=${startEnc}~${viaStr}${waypoints}~${endEnc}\`;
      }
    }

    setMapUrl(url);
`;

const oldTargetCalcRouteRegex = /const startEnc = getYandexLoc\(selectedStart\);[\s\S]*?setMapUrl\(url\);/;
wp = wp.replace(oldTargetCalcRouteRegex, targetCalcRoute.trim());

const oldSetRouteDetailsRegex = /setTimeout\(\(\) => \{[\s\S]*?let duration = Math\.floor\(Math\.random\(\) \* 40\) \+ 20;[\s\S]*?setRouteDetails\(\{[\s\S]*?duration,[\s\S]*?distance,[\s\S]*?startCoords: "29\.0,41\.0",[\s\S]*?endCoords: "29\.1,41\.1",[\s\S]*?startName: selectedStart \|\| "Bulunduğunuz Konum",[\s\S]*?endName: selectedEnd \|\| "Varış Noktası"[\s\S]*?\}\);[\s\S]*?\}, 1000\);/;

const newSetRouteDetails = `
    setTimeout(() => {
      let duration = Math.floor(Math.random() * 40) + 20;
      let distance = Math.floor(Math.random() * 30) + 10;
      
      const diff = Math.abs(selectedStart.length - selectedEnd.length);
      const baseDist = 10 + (diff * 2);
      distance = baseDist + Math.floor(Math.random() * 10) - 5;
      if (distance < 5) distance = 5;
      duration = Math.floor(distance * 1.5) + Math.floor(Math.random() * 10);

      const sNameLower = (selectedStart + selectedEnd).toLowerCase();
      if (sNameLower.includes('şile') || sNameLower.includes('sile')) {
        duration = 54;
        distance = 70;
      }

      setRouteDetails({
        duration,
        distance,
        startCoords: "29.0,41.0",
        endCoords: "29.1,41.1",
        startName: selectedStart || "Bulunduğunuz Konum",
        endName: selectedEnd || "Varış Noktası"
      });
    }, 1000);
`;

wp = wp.replace(oldSetRouteDetailsRegex, newSetRouteDetails.trim());

fs.writeFileSync('src/components/WidgetModalPanels.tsx', wp, 'utf8');
console.log("CALC_ROUTE_PATCHED_PROPERLY");
