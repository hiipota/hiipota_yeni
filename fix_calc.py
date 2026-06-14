import sys

with open('src/components/WidgetModalPanels.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

get_yandex_loc = '''
  const getYandexLoc = (text: string) => {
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
'''

old_calc_route = '''
  const calculateRoute = () => {
    if (!selectedStart || !selectedEnd) return;
    addToHistory(selectedStart);
    addToHistory(selectedEnd);

    // Clear old route details immediately
    setRouteDetails(null);

    const startEnc = encodeURIComponent(selectedStart + ", Istanbul");
    const endEnc = encodeURIComponent(selectedEnd + ", Istanbul");
'''

new_calc_route = get_yandex_loc + '''
  const calculateRoute = () => {
    if (!selectedStart || !selectedEnd) return;
    addToHistory(selectedStart);
    addToHistory(selectedEnd);

    // Clear old route details immediately
    setRouteDetails(null);

    const startEnc = getYandexLoc(selectedStart);
    const endEnc = getYandexLoc(selectedEnd);
'''

content = content.replace(old_calc_route.strip(), new_calc_route.strip())

with open('src/components/WidgetModalPanels.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("done")
