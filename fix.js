const fs = require('fs');
let content = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf-8');

const oldStr =   const calculateRoute = () => {
    if (!selectedStart || !selectedEnd) return;
    addToHistory(selectedStart);
    addToHistory(selectedEnd);

    // Clear old route details immediately
    setRouteDetails(null);

    const startEnc = encodeURIComponent(selectedStart + ", Istanbul");
    const endEnc = encodeURIComponent(selectedEnd + ", Istanbul");;

const newStr =   const getYandexLoc = (text) => {
    if (!text) return "";
    const loc = LOCATIONS.find(l => l.name === text);
    if (loc) {
      const [lon, lat] = loc.coords.split(",");
      return \\,\\;
    }

    const lower = text.toLowerCase();
    if (lower.includes("şile") || lower.includes("sile")) {
        return "41.1744,29.6131";
    }
    if (lower.includes("feneryolu")) {
        return "40.9856,29.0435";
    }
    if (lower.includes("kadıköy") || lower.includes("kadikoy")) {
        return "40.990,29.022";
    }

    let t = text.split("(")[0].trim();
    t = t.replace(/, Türkiye/gi, "").trim();
    if (!t.toLowerCase().includes("istanbul") && !t.toLowerCase().includes("i̇stanbul")) {
        t += ", Istanbul";
    }
    return encodeURIComponent(t);
  };

  const calculateRoute = () => {
    if (!selectedStart || !selectedEnd) return;
    addToHistory(selectedStart);
    addToHistory(selectedEnd);

    // Clear old route details immediately
    setRouteDetails(null);

    const startEnc = getYandexLoc(selectedStart);
    const endEnc = getYandexLoc(selectedEnd);;

content = content.replace(oldStr.trim(), newStr.trim());
fs.writeFileSync('src/components/WidgetModalPanels.tsx', content, 'utf-8');
console.log('Replaced calculateRoute successfully');
