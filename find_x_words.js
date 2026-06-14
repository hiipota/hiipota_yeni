const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

const fileMap = {};

walkDir('./src', (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Look for words with 'x' surrounded by turkish/english letters
    let words = content.match(/\b[a-zA-ZçğıöşüÇĞİÖŞÜ]*x[a-zA-ZçğıöşüÇĞİÖŞÜ]*\b/ig) || [];
    
    const whitelist = ['x', 'X', 'px', 'clsx', 'flex', 'text', 'max', 'box', 'ctx', 'index', 'next', 'axios', 'export', 'tsx', 'require', 'fixed', 'context', 'execute', 'exception', 'external', 'extends', 'express', 'extra', 'exact', 'expand', 'explore', 'expect', 'exclude', 'extract', 'complex', 'matrix', 'prefix', 'suffix', 'pixel', 'syntax', 'hex', 'axis', 'proxy', 'regex', 'mix', 'checkbox', 'expense', 'excellent', 'experience', 'example', 'exist', 'expire', 'explain', 'exports'];
    
    words.forEach(w => {
      let lw = w.toLowerCase();
      let isWhitelisted = whitelist.some(wh => lw.includes(wh));
      if (!isWhitelisted) {
        if (!fileMap[w]) fileMap[w] = [];
        if (!fileMap[w].includes(filePath)) fileMap[w].push(filePath);
      }
    });

    // Also look for specific uppercase words that might be broken like DSNYA -> DÜNYA, SİMSLASYON
    let sWords = content.match(/\b[A-ZÇĞİÖŞÜ]*S[A-ZÇĞİÖŞÜ]*\b/g) || [];
    const sWhitelist = ['START', 'SELECT', 'SYSTEM', 'STATUS', 'SUCCESS', 'SERVER', 'SET', 'STATE', 'SEND', 'SAVE', 'SEARCH', 'SHOW', 'SIZE', 'SORT', 'STEP', 'STYLE', 'SUBMIT', 'STRING', 'STORE', 'SOURCE', 'SESSION', 'SECURITY', 'SECRET', 'SCRIPT', 'SCHEMA', 'SCREEN', 'SCROLL', 'SECTION', 'SPEED', 'SPREAD', 'SPACE', 'SPAN', 'SPLIT', 'SQL', 'SSL', 'STRICT', 'SUPER', 'SYMBOL', 'SYNC', 'SYS'];
    sWords.forEach(w => {
        if (w.length > 4 && !sWhitelist.some(wh => w.includes(wh)) && w !== w.toLowerCase()) {
           if(w.includes('S') && (w.includes('Ü') || w.includes('İ') || w.includes('Ö') || w.includes('Ç') || w.includes('Ğ'))) {
               // likely Turkish uppercase with broken 'Ü' as 'S'
           }
        }
    });
  }
});

let output = "";
for (let w in fileMap) {
  output += w + " -> " + fileMap[w].join(", ") + "\n";
}

fs.writeFileSync("suspicious_x_words.txt", output, "utf8");
console.log("Done");