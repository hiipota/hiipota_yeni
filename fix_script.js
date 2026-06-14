const fs = require('fs');
let f1 = 'src/components/ModuleBanner.tsx';
let d1 = fs.readFileSync(f1, 'utf8');
d1 = d1.replace(/group mb-4 flex flex-col overflow-hidden transition-all duration-300/, 'group mb-4 flex flex-col transition-all duration-300');
fs.writeFileSync(f1, d1);

let f2 = 'src/components/TenantSelectorNavigation.tsx';
let d2 = fs.readFileSync(f2, 'utf8');
d2 = d2.replace(/TSM ŞİRKETLERİ G R/, 'TSM ŞİRKETLERİ GÖR');
fs.writeFileSync(f2, d2);

let f3 = 'src/app/panel/page.tsx';
let d3 = fs.readFileSync(f3, 'utf8');
d3 = d3.replace(/ŞŞirket/g, 'Şirket');
fs.writeFileSync(f3, d3);

let f4 = 'src/app/panel/dashboard/components/CelebrationList.tsx';
let d4 = fs.readFileSync(f4, 'utf8');
d4 = d4.replace(/x/g, '🎉');
d4 = d4.replace(/Köxesi/g, 'Köşesi');
d4 = d4.replace(/x  Doxum Günü/g, '🎂 Doğum Günü');
d4 = d4.replace(/x ️/g, '⭐');
d4 = d4.replace(/x \{c\.tenantName\}/g, '🏢 {c.tenantName}');
fs.writeFileSync(f4, d4);