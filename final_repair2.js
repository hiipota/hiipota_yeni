const fs = require('fs');

let file = 'src/components/WidgetModalPanels.tsx';
if (fs.existsSync(file)) {
  let content = fs.readFileSync(file, 'utf8');

  // Text fixes
  content = content.replace(/GSN BATIMI/g, 'GÜN BATIMI');
  content = content.replace(/GSN DOĞUMU/g, 'GÜN DOĞUMU');
  content = content.replace(/Gündoxumu/g, 'Gündoğumu');
  
  // Icon / Mojibake fixes
  content = content.replace(/â ž/g, '∞');
  content = content.replace(/â "/g, '-');
  content = content.replace(/â⬠º/g, '↺');
  content = content.replace(/â⬠¦/g, '...');
  
  // Decorative lines fixes in comments
  content = content.replace(/â⬝\x1Aâ⬝\x1Aâ⬝\x1A/g, '---');
  content = content.replace(/â⬝.â⬝.â⬝./g, '---'); // generic match for corrupted borders
  
  // Clean up corrupted emojis
  content = content.replace(/[\x00-\x1F\x7F]*x[\x00-\x1F\x7F]*& 5 GÜNLÜK TAHMİN/g, '📅 5 GÜNLÜK TAHMİN');

  fs.writeFileSync(file, content, 'utf8');
  console.log("WidgetModalPanels.tsx fully repaired.");
}
