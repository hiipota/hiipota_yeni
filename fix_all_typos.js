const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

const map = [
  [/\bBATIX\b/g, 'BATIŞ'],
  [/\bBatıx\b/g, 'Batış'],
  [/\bDOXUX\b/g, 'DOĞUŞ'],
  [/\bDoxux\b/g, 'Doğuş'],
  [/\bGSNEŞ\b/g, 'GÜNEŞ'],
  [/\bGsneş\b/g, 'Güneş'],
  [/\bDSNYA\b/g, 'DÜNYA'],
  [/\bDsnya\b/g, 'Dünya'],
  [/\bSİMSLASYON/g, 'SİMÜLASYON'],
  [/\bSimslasyon/g, 'Simülasyon'],
  [/\bGSNLSK\b/g, 'GÜNLÜK'],
  [/\bGsnlsk\b/g, 'Günlük'],
  [/\bIxık\b/g, 'Işık'],
  [/\bIxığı\b/g, 'Işığı'],
  [/\bsürüx/g, 'sürüş'],
  [/\bSürüx/g, 'Sürüş'],
  [/\bTixört/g, 'Tişört'],
  [/\bDoxum\b/g, 'Doğum'],
  [/\bDOXUM\b/g, 'DOĞUM'],
  [/D NGS/g, 'DÖNGÜ'],
  [/ nemli/g, 'Önemli'],
  [/xR️ METEOROLOJİK/g, '🌦️ METEOROLOJİK'],
  [/AKILLI ASİSTAN  ZETİ/g, 'AKILLI ASİSTAN ÖZETİ'],
  [/xa Canlı Trafik/g, '🚗 Canlı Trafik'],
  [/xa İBB CANLI/g, '🚦 İBB CANLI'],
  [/[\x00-\x1F\x7F]+x[\x00-\x1F\x7F]+Doxum/g, '🎂 DOĞUM'],
  [/[\x00-\x1F\x7F]+x\s*️/g, '⭐'],
  [/xŸ[\x00-\x1F\x7F]*/g, '☀️ '],
  [/xŸS/g, '📍']
];

walkDir('./src', (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;
    
    for (const [regex, replacement] of map) {
      content = content.replace(regex, replacement);
    }

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed:', filePath);
    }
  }
});