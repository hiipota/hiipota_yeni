const fs = require('fs');

// We will update Sidebar.tsx and ModuleBanner.tsx to remove "slate-950" (which looks black)
// and use "indigo-950" or "blue-950" consistently.
function replaceInFile(file) {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;
  
  // Replace slate-950 with blue-950 in gradients
  if (content.includes('to-slate-950')) {
    content = content.replace(/to-slate-950/g, 'to-blue-950');
    changed = true;
  }
  
  // If the user wants the banner and sidebar to be perfectly matched to the menu
  // Let's just make the sidebar and banner uniformly blue/indigo without black.
  if (content.includes('from-blue-800 via-blue-950 to-blue-950')) {
    // Actually, maybe they want indigo? Let's use from-indigo-900 via-indigo-950 to-indigo-900
    content = content.replace(/from-blue-800 via-blue-950 to-blue-950/g, 'from-indigo-900 via-indigo-950 to-indigo-900');
    content = content.replace(/from-blue-800 via-blue-950 to-slate-950/g, 'from-indigo-900 via-indigo-950 to-indigo-900');
    changed = true;
  }
  
  // Fallback if it's still blue-800
  if (content.includes('from-blue-800 via-blue-950')) {
    content = content.replace(/from-blue-800 via-blue-950/g, 'from-indigo-900 via-indigo-950');
    changed = true;
  }

  // Find pure black backgrounds or slate-900/950 backgrounds
  if (content.includes('bg-slate-950')) {
    content = content.replace(/bg-slate-950/g, 'bg-indigo-950');
    changed = true;
  }
  
  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated:', file);
  }
}

replaceInFile('src/components/Sidebar.tsx');
replaceInFile('src/components/ModuleBanner.tsx');
replaceInFile('src/app/panel/settings/page.tsx');
