const fs = require('fs');
const path = require('path');

const menuPath = path.join(__dirname, '..', 'src', 'lib', 'menu-definitions.ts');
if (fs.existsSync(menuPath)) {
  let content = fs.readFileSync(menuPath, 'utf8');
  // isCore: false olan degeri true yapalım
  content = content.replace(
    'exams: { name: "Sınav Modülü", href: "/panel/exams", icon: ClipboardCheck, isCore: false }',
    'exams: { name: "Sınav Modülü", href: "/panel/exams", icon: ClipboardCheck, isCore: true }'
  );
  fs.writeFileSync(menuPath, content, 'utf8');
  console.log('menu-definitions.ts updated to isCore: true');
}
