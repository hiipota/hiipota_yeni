const fs = require('fs');
const path = require('path');

const dict = {
  'Ä°': 'İ',
  'Ä±': 'ı',
  'Ã–': 'Ö',
  'Ã¶': 'ö',
  'Ã‡': 'Ç',
  'Ã§': 'ç',
  'Åž': 'Ş',
  'ÅŸ': 'ş',
  'Ãœ': 'Ü',
  'Ã¼': 'ü',
  'Äž': 'Ğ',
  'ÄŸ': 'ğ',
  'Å': 'Ş',
  'Y': 'ş',
  'Ǭ': 'ü',
  '?': 'Ş', // wait,  could be anything. Be careful with .
  'Ã': 'İ', // wait, Ã by itself? No.
};

// Also let's check for specific words that got corrupted in the output:
// SÄ°STEM Ã–ZETÄ° -> SİSTEM ÖZETİ
// Åžirket -> Şirket (wait, Åž is Åž +  ?)
// YÃ¶netimi -> Yönetimi
// ÅŸey -> şey
// altÄ±nda -> altında
// Ä°ÅŸletmenizin -> İşletmenizin
// nabzÄ±nÄ± -> nabzını
// Anlık Aktif -> Anlık Aktif (Correct)
// Åirketinizdeki -> Şirketinizdeki
// BaÅŸarÄ± -> Başarı
// OkunmamÄ±ÅŸ -> Okunmamış

const exactDict = {
  'SÄ°STEM Ã–ZETÄ°': 'SİSTEM ÖZETİ',
  'Åžirket': 'Şirket',
  'Åžirket': 'Şirket',
  'Åirket': 'Şirket',
  'YÃ¶netimi': 'Yönetimi',
  'ÅŸey': 'şey',
  'altÄ±nda': 'altında',
  'Ä°ÅŸletmenizin': 'İşletmenizin',
  'nabzÄ±nÄ±': 'nabzını',
  'BaÅŸarÄ±': 'Başarı',
  'OkunmamÄ±ÅŸ': 'Okunmamış',
  'ZIMMET YA1NETIMI': 'ZİMMET YÖNETİMİ', // In the image!
  'Ä°': 'İ',
  'Ä±': 'ı',
  'Ã–': 'Ö',
  'Ã¶': 'ö',
  'Ã‡': 'Ç',
  'Ã§': 'ç',
  'Åž': 'Ş',
  'ÅŸ': 'ş',
  'Ãœ': 'Ü',
  'Ã¼': 'ü',
  'Äž': 'Ğ',
  'ÄŸ': 'ğ'
};

const content = fs.readFileSync('src/app/panel/page.tsx', 'utf8');
let newContent = content;
for (const [bad, good] of Object.entries(exactDict)) {
  newContent = newContent.split(bad).join(good);
}
fs.writeFileSync('src/app/panel/page_test.tsx', newContent, 'utf8');
console.log('Test file created');
