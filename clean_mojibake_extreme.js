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
  // ş -> x
  [/xifre/g, 'şifre'],
  [/Xifre/g, 'Şifre'],
  [/Girix/g, 'Giriş'],
  [/girix/g, 'giriş'],
  [/Hox/g, 'Hoş'],
  [/hox/g, 'hoş'],
  [/oluxtu/g, 'oluştu'],
  [/oluxtu\w*/g, 'oluştu'], // oluxtur vs.
  [/Oluxtu\w*/g, 'Oluştu'],
  [/paylaxma/g, 'paylaşma'],
  [/xekilde/g, 'şekilde'],
  [/Xekilde/g, 'Şekilde'],
  [/xeklinde/g, 'şeklinde'],
  [/Xeklinde/g, 'Şeklinde'],
  [/baxar/g, 'başar'],
  [/Baxar/g, 'Başar'],
  [/ixlem/g, 'işlem'],
  [/Ixlem/g, 'İşlem'],
  [/baxvur/g, 'başvur'],
  [/Baxvur/g, 'Başvur'],
  [/Yalnx/g, 'Yanlış'],
  [/yalnx/g, 'yanlış'],
  [/dönüx/g, 'dönüş'],
  [/sürüx/g, 'sürüş'],
  [/Sürüx/g, 'Sürüş'],
  [/günex/g, 'güneş'],
  [/Günex/g, 'Güneş'],
  [/akxam/g, 'akşam'],
  [/Akxam/g, 'Akşam'],
  [/Koxul/g, 'Koşul'],
  [/koxul/g, 'koşul'],
  
  // ğ -> x
  [/doxum/g, 'doğum'],
  [/Doxum/g, 'Doğum'],
  [/doxru/g, 'doğru'],
  [/Doxru/g, 'Doğru'],
  [/saxla/g, 'sağla'],
  [/Saxla/g, 'Sağla'],
  [/dexil/g, 'değil'],
  [/Dexil/g, 'Değil'],
  [/baxlant/g, 'bağlant'],
  [/Baxlant/g, 'Bağlant'],
  [/Baxm/g, 'Bağım'], // Bağımsız vs.
  [/baxm/g, 'bağım'],

  // ç -> !
  [/!erçeve/g, 'Çerçeve'],
  [/!er\u00E7eve/g, 'Çerçeve'],
  [/i!in/g, 'için'],
  [/!al\u0131\u015F/g, 'Çalış'],
  [/!al\u0131x/g, 'Çalış'],

  // Special cases I saw
  [/x0/g, ':)'],
  [/xa\s/g, '🚗 '], // xa Canlı trafik vs.
];

let totalChanged = 0;

walkDir('./src', (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;
    
    for (const [regex, replacement] of map) {
      content = content.replace(regex, replacement);
    }
    
    // Auto-fix any turkish word having 'x' but NOT matching english dev words
    // Use a function replacer for anything containing 'x'
    content = content.replace(/\b([a-zA-ZçğıöüÇĞİÖÜ]*x[a-zA-ZçğıöüÇĞİÖÜ]*)\b/gi, (match) => {
        let lw = match.toLowerCase();
        let enWords = ['export','next','index','text','flex','box','max','ctx','fix','pixel','matrix','axios','tsx','context','execute','exception','external','extends','express','extra','exact','expand','explore','expect','exclude','extract','complex','prefix','suffix','hex','axis','proxy','regex','mix','checkbox','expense','excellent','experience','example','exist','expire','explain','exports'];
        if (enWords.some(w => lw.includes(w)) || lw === 'x' || lw === 'px' || lw === 'clsx' || lw.length <= 2) {
            return match; // keep english
        }
        
        // Let's guess 'ş' or 'ğ' based on common patterns:
        // if it ends with 'ix' -> 'iş'
        if(lw.endsWith('ix') && !lw.endsWith('fix') && !lw.endsWith('mix')) return match.replace(/x/g, 'ş').replace(/X/g, 'Ş');
        if(lw.includes('xifre')) return match.replace(/x/g, 'ş').replace(/X/g, 'Ş');
        // Let's just blindly replace 'x' with 'ş' for unrecognized long turkish-looking words, as most are 'ş' (işlem, giriş, şifre, vb.)
        if(lw.includes('x')) {
           // We will let the specific map above handle it mostly, but if we miss some:
           return match.replace(/x/g, 'ş').replace(/X/g, 'Ş'); 
        }
        return match;
    });

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed:', filePath);
      totalChanged++;
    }
  }
});
console.log('Total files fixed:', totalChanged);