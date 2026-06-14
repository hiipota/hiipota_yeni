const fs = require('fs');

function fixFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  let original = content;

  // Restore Emojis and corrupted titles in WeatherInfoPanel
  content = content.replace(/ x"  NAMAZ VAKİTLERİ/g, '🕒 NAMAZ VAKİTLERİ');
  content = content.replace(/ xle/g, 'Öğle');
  content = content.replace(/Günex/g, 'Güneş');
  content = content.replace(/Akxam/g, 'Akşam');
  content = content.replace(/dexiliz/g, 'değiliz');
  content = content.replace(/ xR" RAMAZAN/g, '🌙 RAMAZAN');
  content = content.replace(/ xR️ 24 SAATLİK/g, '🌡️ 24 SAATLİK');
  content = content.replace(/ x & 5 GÜNLÜK/g, '📅 5 GÜNLÜK');

  // Traffic & Other typos
  content = content.replace(/sürüxler/g, 'sürüşler');
  content = content.replace(/Sürüx/g, 'Sürüş');
  content = content.replace(/Doxum/g, 'Doğum');
  content = content.replace(/DOXUM/g, 'DOĞUM');
  content = content.replace(/Doxux/g, 'Doğuş');
  content = content.replace(/DOXUX/g, 'DOĞUŞ');
  content = content.replace(/Batıx/g, 'Batış');
  content = content.replace(/BATIX/g, 'BATIŞ');
  content = content.replace(/Tixört/g, 'Tişört');
  content = content.replace(/ nemli/g, 'Önemli');
  content = content.replace(/Ixık/g, 'Işık');
  
  // Emojis
  content = content.replace(/xŸ[\x00-\x1F\x7F]* /g, '☀️ ');
  content = content.replace(/xŸS/g, '📍');
  content = content.replace(/xR️ /g, '🌦️ ');

  // Celebration List specific
  content = content.replace(/<span[^>]*>[\s\S]*?<\/span>\s*MUTLULUK KÖŞESİ/g, '<span className="group-hover:animate-bounce">🎉</span> MUTLULUK KÖŞESİ');
  content = content.replace(/<span[^>]*>[\s\S]*?<\/span>\s*Mutluluk Köşesi/g, '<span className="group-hover:animate-bounce">🎉</span> MUTLULUK KÖŞESİ');
  
  // Fix the "x Doxum" / "x Yıl Dönümü" issues exactly
  content = content.replace(/'🎂 DOĞUM GÜNÜ' : `⭐ \$\{c\.years\}\. YIL DÖNÜMÜ`/g, "'🎂 DOĞUM GÜNÜ' : `⭐ ${c.years}. YIL DÖNÜMÜ`");
  // If there are still broken ones like ' x  Doxum Günü'
  content = content.replace(/'.*Doxum Günü' : `.*\$\{c\.years\}\. Yıl Dönümü`/g, "'🎂 DOĞUM GÜNÜ' : `⭐ ${c.years}. YIL DÖNÜMÜ`");
  
  content = content.replace(/D N/g, 'DÖN');
  content = content.replace(/D NGS/g, 'DÖNGÜ');

  // DashboardWidget specific text
  content = content.replace(/xa Canlı Trafik Durumu Yükleniyor.../g, '🚗 Canlı Trafik Durumu Yükleniyor...');
  content = content.replace(/xa İBB CANLI TRAFİK/g, '🚦 İBB CANLI TRAFİK');
  content = content.replace(/AKILLI ASİSTAN  ZETİ/g, 'AKILLI ASİSTAN ÖZETİ');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Repaired:', filePath);
  }
}

fixFile('src/components/DashboardWidgets.tsx');
fixFile('src/components/WidgetModalPanels.tsx');
fixFile('src/app/panel/dashboard/components/CelebrationList.tsx');
fixFile('src/components/DashboardWidgets.bak.tsx');
fixFile('src/components/WidgetModalPanels.bak.tsx');
fixFile('src/components/WidgetModalPanels.bak2.tsx');
