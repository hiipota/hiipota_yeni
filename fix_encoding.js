const fs = require('fs');

// 1) CelebrationList.tsx
let file1 = 'src/app/panel/dashboard/components/CelebrationList.tsx';
let d1 = fs.readFileSync(file1, 'utf8');

d1 = d1.replace(/<span className="group-hover:animate-bounce"> 🎉<\/span> Mutluluk Köşesi/g, '<span className="group-hover:animate-bounce">🎉</span> MUTLULUK KÖŞESİ');
d1 = d1.replace(/x\s+Doxum Günü/g, '🎂 DOĞUM GÜNÜ');
d1 = d1.replace(/x ️ \$\{c\.years\}\. Yıl Dönümü/g, '⭐ ${c.years}. YIL DÖNÜMÜ');

fs.writeFileSync(file1, d1);

// 2) DashboardWidgets.tsx
let file2 = 'src/components/DashboardWidgets.tsx';
let d2 = fs.readFileSync(file2, 'utf8');

d2 = d2.replace(/xa Canlı Trafik Durumu Yükleniyor\.\.\./g, '🚗 Canlı Trafik Durumu Yükleniyor...');
d2 = d2.replace(/xa İBB CANLI TRAFİK/g, '🚦 İBB CANLI TRAFİK');
d2 = d2.replace(/keyifli sürüxler\./g, 'keyifli sürüşler.');
d2 = d2.replace(/xR️ METEOROLOJİK ANALİZ/g, '🌦️ METEOROLOJİK ANALİZ');
d2 = d2.replace(/AKILLI ASİSTAN  ZETİ/g, 'AKILLI ASİSTAN ÖZETİ');
d2 = d2.replace(/ nemli Gün/g, 'Önemli Gün');
d2 = d2.replace(/Tixört/g, 'Tişört');

fs.writeFileSync(file2, d2);