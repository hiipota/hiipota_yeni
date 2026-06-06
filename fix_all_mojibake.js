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
  'Åirket': 'Şirket',
  'ZIMMET YA1NETIMI': 'ZİMMET YÖNETİMİ'
};

function searchAndReplace(dir) {
  let count = 0;
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) {
      count += searchAndReplace(p);
    } else if (p.endsWith('.tsx') || p.endsWith('.ts')) {
      let content = fs.readFileSync(p, 'utf8');
      let changed = false;
      
      // We will do a generic latin1 -> utf8 decode on specific words
      // SÄ°STEM Ã–ZETÄ°
      const words = content.match(/[^\x00-\x7F]+/g);
      if (words) {
        for (const word of new Set(words)) {
          // If the word contains at least one weird char from our double-encoded list
          if (/[\xc2-\xc5]/.test(word)) {
            try {
              const decoded = Buffer.from(word, 'latin1').toString('utf8');
              // Check if decoded makes sense (only contains valid Turkish/Latin chars)
              if (/^[a-zA-ZİıÖöÇçŞşÜüĞğ\s]+$/.test(decoded) && decoded !== word && !decoded.includes('\uFFFD')) {
                content = content.split(word).join(decoded);
                changed = true;
              }
            } catch (e) {}
          }
        }
      }
      
      // Also apply manual dictionary replacements just in case
      for (const [bad, good] of Object.entries(dict)) {
        if (content.includes(bad)) {
          content = content.split(bad).join(good);
          changed = true;
        }
      }

      if (changed) {
        fs.writeFileSync(p, content, 'utf8');
        console.log('Fixed:', p);
        count++;
      }
    }
  }
  return count;
}
console.log('Files changed:', searchAndReplace('./src'));
