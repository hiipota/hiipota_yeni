const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

// Read the previously created replacements file or create a robust map
const map = [
  // Specific words
  [/k\uFFFDdem/g, 'kıdem'],
  [/diledi\uFFFDim/g, 'dilediğim'],
  [/sa\uFFFDl\uFFFDyor/g, 'sağlıyor'],
  [/al\uFFFD\uFFFDanlara/g, 'çalışanlara'],
  [/hakk\uFFFDnda/g, 'hakkında'],
  [/d\uFFFD\uFFFDD\uFFFDndaki/g, 'dışındaki'],
  [/y\uFFFDneticimle/g, 'yöneticimle'],
  [/bozulmamas\uFFFD/g, 'bozulmaması'],
  [/kay\uFFFDtlar/g, 'kayıtlar'],
  [/a\uFFFD\uFFFD\uFFFD\uFFFDdadr/g, 'aşağıdadır'],
  [/a\uFFFDa\uFFFD\uFFFDdad\uFFFDr/g, 'aşağıdadır'],
  [/ilan\uFFFDn\uFFFDz\uFFFDn/g, 'ilanınızın'],
  [/\uFFFD?FREN\uFFFDZ/g, 'ŞİFRENİZ'],
  [/\?FREN\uFFFDZ/g, 'ŞİFRENİZ'],
  [/\uFFFDeffaf/g, 'şeffaf'],
  [/\uFFFDartlar\uFFFD/g, 'şartları'],
  [/g\u01ECr\u01EClt\u01EC/g, 'gürültü'],
  [/\uFFFD?ARTLARI/g, 'ŞARTLARI'],
  [/\?ARTLARI/g, 'ŞARTLARI'],
  [/De\uFFFDYerlendirme/g, 'Değerlendirme'],
  [/bulunmam\uFFFDY/g, 'bulunmamış'],
  [/sonu\uFFFDlanm\uFFFDY/g, 'sonuçlanmış'],
  [/\uFFFD-NER\uFFFDLEN/g, 'ÖNERİLEN'],
  [/E\uFFFD\?T\uFFFDMLER/g, 'EĞİTİMLER'],
  [/E\?T\uFFFDMLER/g, 'EĞİTİMLER'],
  [/\uFFFD-NER\uFFFDLER/g, 'ÖNERİLER'],
  [/\uFFFDzellik/g, 'özellik'],
  [/Sonu\uFFFD/g, 'Sonuç'],
  [/bulunamad\uFFFD/g, 'bulunamadı'],
  [/\uFFFDok/g, 'çok'],
  [/\uFFFD\uFFFDz\uFFFDm/g, 'çözüm'],
  
  // Single Character map for remaining issues
  [/\u01EC/g, 'ü'], // Ǭ
];

let totalChanged = 0;

walkDir('./src', (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;
    
    // First apply explicit map
    for (const [regex, replacement] of map) {
      content = content.replace(regex, replacement);
    }

    if (content !== original) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log('Fixed:', filePath);
      totalChanged++;
    }
  }
});
console.log('Total files fixed:', totalChanged);