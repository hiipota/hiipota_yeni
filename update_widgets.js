const fs = require('fs');

function fixFile(file) {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');

  const charFixes = {
    'ğŸš¦': '🚦',
    'ğŸŒ¤ï¸': '🌤️',
    'â€¢': '•',
    'Â°': '°',
    'Ã°': 'ğ',
    'Ã§': 'ç',
    'Ã¼': 'ü',
    'Ã¶': 'ö',
    'Ä±': 'ı',
    'Ä°': 'İ',
    'ÅŸ': 'ş',
    'Åž': 'Ş',
    'Ã–': 'Ö',
    'Ã‡': 'Ç',
    'Ãœ': 'Ü',
    'ÄŸ': 'ğ',
    'Äž': 'Ğ',
    'â€“': '-',
    'â€”': '—',
    'â€˜': '\'',
    'â€™': '\'',
    'â€œ': '\"',
    'â€”': '\"',
    'ğŸ”¥': '🔥',
    'ğŸ‘€': '👀',
    'ğŸ—ºï¸': '🗺️'
  };

  for (let [bad, good] of Object.entries(charFixes)) {
    content = content.split(bad).join(good);
  }

  content = content.replace(/Ys/g, '🚦');
  content = content.replace(/Y'/g, '💥');
  content = content.replace(/s\?/g, '⚠️');
  content = content.replace(/YOϋ\?/g, '🌤️');

  content = content.replace(/text-\[12px\]/g, 'text-[clamp(9px,3cqi,12px)]');
  content = content.replace(/text-\[13px\]/g, 'text-[clamp(10px,3.5cqi,13px)]');
  content = content.replace(/text-\[14px\]/g, 'text-[clamp(10px,3.5cqi,14px)]');
  content = content.replace(/text-\[15px\]/g, 'text-[clamp(11px,4cqi,15px)]');
  content = content.replace(/text-\[22px\]/g, 'text-[clamp(14px,5.5cqi,22px)]');
  content = content.replace(/text-\[24px\]/g, 'text-[clamp(16px,6cqi,24px)]');
  content = content.replace(/text-4xl/g, 'text-[clamp(1.5rem,7cqi,2.25rem)]');
  content = content.replace(/text-6xl/g, 'text-[clamp(2.5rem,12cqi,3.75rem)]');
  content = content.replace(/text-8xl/g, 'text-[clamp(4rem,20cqi,6rem)]');
  content = content.replace(/text-9xl/g, 'text-[clamp(5rem,25cqi,8rem)]');

  fs.writeFileSync(file, content, 'utf8');
}

['./src/components/DashboardWidgets.tsx', './src/components/WidgetModalPanels.tsx', './src/components/CombinedWeatherTrafficBox.tsx'].forEach(fixFile);

const combinedPath = './src/components/CombinedWeatherTrafficBox.tsx';
if (fs.existsSync(combinedPath)) {
  let combined = fs.readFileSync(combinedPath, 'utf8');
  if (!combined.includes('@container')) {
    combined = combined.replace(/className="flex-1 min-h-\[300px\] w-full"/g, 'className="flex-1 min-h-[300px] w-full @container"');
    fs.writeFileSync(combinedPath, combined, 'utf8');
  }
}
