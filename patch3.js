const fs = require('fs');
let content = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

const target1 = 'const startEnc = encodeURIComponent(selectedStart + ", Istanbul");';
const target2 = 'const endEnc = encodeURIComponent(selectedEnd + ", Istanbul");';

if (content.includes(target1) && content.includes(target2)) {
  content = content.replace(target1, 'const startEnc = getYandexLoc(selectedStart);');
  content = content.replace(target2, 'const endEnc = getYandexLoc(selectedEnd);');
  
  if (!content.includes('const getYandexLoc = ')) {
    const fnStr = "  const getYandexLoc = (text: string) => {\n    if (!text) return '';\n    const loc = LOCATIONS.find(l => l.name === text);\n    if (loc) {\n      const [lon, lat] = loc.coords.split(',');\n      return lat + ',' + lon;\n    }\n    const lower = text.toLowerCase();\n    if (lower.includes('şile') || lower.includes('sile')) { return '41.1744,29.6131'; }\n    if (lower.includes('feneryolu')) { return '40.9856,29.0435'; }\n    if (lower.includes('kadıköy') || lower.includes('kadikoy')) { return '40.990,29.022'; }\n    let t = text.split('(')[0].trim();\n    t = t.replace(/, Türkiye/gi, '').trim();\n    if (!t.toLowerCase().includes('istanbul') && !t.toLowerCase().includes('i̇stanbul')) { t += ', Istanbul'; }\n    return encodeURIComponent(t);\n  };\n";
    content = content.replace('const calculateRoute = () => {', fnStr + '\n  const calculateRoute = () => {');
  }
  
  fs.writeFileSync('src/components/WidgetModalPanels.tsx', content, 'utf8');
  console.log('PATCH_SUCCESS');
} else {
  console.log('OLD_STR_NOT_FOUND');
}
