const fs = require('fs');
let file = 'src/components/WidgetModalPanels.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace exact matches with a greedy match for the hidden characters between sun and GSNEŞ
content = content.replace(/☀️.*?GSNEŞ SİMÜLASYONU VE ANALİZ/g, '☀️ GÜNEŞ SİMÜLASYONU VE ANALİZ');
content = content.replace(/☀️.*?DÜNYA GSNEŞ SİMÜLASYONU/g, '☀️ DÜNYA GÜNEŞ SİMÜLASYONU');

// Fallback replacements
content = content.replace(/DSNYA/g, 'DÜNYA');
content = content.replace(/GSNEŞ/g, 'GÜNEŞ');
content = content.replace(/GSNLSK/g, 'GÜNLÜK');

fs.writeFileSync(file, content, 'utf8');
console.log("WidgetModalPanels.tsx Fixed");