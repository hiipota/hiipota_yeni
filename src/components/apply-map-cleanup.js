const fs = require('fs');

const path = 'c:/Users/SAO/.gemini/antigravity/playground/hidden-event/src/components/DashboardWidgets.tsx';

if (fs.existsSync(path)) {
  let content = fs.readFileSync(path, 'utf8');

  // Match the labelIcon L.divIcon block and replace it
  const labelIconRegex = /const labelIcon = L\.divIcon\(\{[\s\S]*?className: 'custom-segment-label-icon'[\s\S]*?iconAnchor:\s*\[55,\s*42\]\s*\}\);/;

  const newLabelIcon = `const labelIcon = L.divIcon({
            className: 'custom-segment-label-icon',
            html: \`
              <div class="flex flex-col items-center select-none" style="pointer-events: none;">
                <div class="bg-slate-900/90 border border-white/10 text-white rounded-2xl px-3.5 py-2 shadow-2xl flex items-center gap-2 backdrop-blur-md">
                  <span class="w-2 h-2 rounded-full \\\${stg.dotColor} animate-ping"></span>
                  <div class="flex flex-col items-start leading-none text-left">
                    <span class="text-[8.5px] font-black uppercase text-slate-400 tracking-widest">\\\${stg.label}</span>
                    <span class="text-[12px] font-black italic whitespace-nowrap mt-1 text-indigo-200">\\\${stg.dur} dakika</span>
                  </div>
                </div>
                <div class="w-px h-2 bg-white/20"></div>
                <div class="w-1 h-1 bg-white rounded-full shadow"></div>
              </div>
            \`,
            iconSize: [140, 52],
            iconAnchor: [70, 52]
          });`;

  if (content.match(labelIconRegex)) {
    content = content.replace(labelIconRegex, newLabelIcon);
    console.log('Successfully updated stage tooltip font sizes by 20% using regex!');
    fs.writeFileSync(path, content, 'utf8');
  } else {
    console.log('Regex did not match the labelIcon block in DashboardWidgets.tsx');
  }
} else {
  console.log('DashboardWidgets.tsx not found');
}
