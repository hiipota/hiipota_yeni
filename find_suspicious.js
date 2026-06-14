const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach(f => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(dirPath);
  });
}

const suspiciousWords = new Set();
const fileMap = {};

walkDir('./src', (filePath) => {
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    let content = fs.readFileSync(filePath, 'utf8');
    
    // Find words with 'x' surrounded by lowercase letters, excluding common tech words like 'px', 'clsx', 'flex', 'text', 'max', 'box', 'ctx', 'index', 'next', 'axios', 'export'
    // Let's just find any word containing 'x' that is in the JSX text nodes or strings.
    // A simpler regex: find all words containing 'x'
    let words = content.match(/\b[a-zA-ZçğıöşüÇĞİÖŞÜ]*[xX][a-zA-ZçğıöşüÇĞİÖŞÜ]*\b/g) || [];
    
    // Exclude common programming terms
    const whitelist = ['x', 'X', 'px', 'clsx', 'flex', 'text', 'max', 'box', 'ctx', 'index', 'next', 'axios', 'export', 'tsx', 'require', 'fixed', 'context', 'execute', 'exception', 'external', 'extends', 'express', 'extra', 'exact', 'expand', 'explore', 'expect', 'exclude', 'extract', 'complex', 'matrix', 'prefix', 'suffix', 'pixel', 'syntax', 'hex', 'axis', 'proxy', 'regex', 'mix', 'checkbox'];
    
    words.forEach(w => {
      let lw = w.toLowerCase();
      let isWhitelisted = whitelist.some(wh => lw.includes(wh));
      if (!isWhitelisted) {
        suspiciousWords.add(w);
        if (!fileMap[w]) fileMap[w] = [];
        if (!fileMap[w].includes(filePath)) fileMap[w].push(filePath);
      }
    });

    // Let's also look for words with 'S' where 'Ü' might be expected (harder to do automatically, we will inspect the 'x' ones first).
    // And look for words like " nemli" (space followed by word)
    let brokenSpaces = content.match(/\b[A-Za-zçğıöşüÇĞİÖŞÜ]{1}\s+[A-Za-zçğıöşüÇĞİÖŞÜ]{3,}\b/g) || [];
    brokenSpaces.forEach(w => {
       // example: "D NGS" or "A ZETİ"
       suspiciousWords.add("SPACE_BROKEN:" + w);
       if (!fileMap["SPACE_BROKEN:" + w]) fileMap["SPACE_BROKEN:" + w] = [];
       if (!fileMap["SPACE_BROKEN:" + w].includes(filePath)) fileMap["SPACE_BROKEN:" + w].push(filePath);
    });
  }
});

let output = "";
suspiciousWords.forEach(w => {
  output += w + " -> " + fileMap[w].join(", ") + "\n";
});

fs.writeFileSync("suspicious_words.txt", output, "utf8");
console.log("Done. Wrote to suspicious_words.txt");