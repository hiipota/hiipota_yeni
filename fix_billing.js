const fs = require('fs');
let content = fs.readFileSync('src/app/panel/billing/page.tsx', 'utf8');

// Fix the missing backticks
content = content.replace('return ${d} Gün ${h} Saat;', 'return `${d} Gün ${h} Saat`;');
content = content.replace('return ${d} Gün  Saat;', 'return `${d} Gün ${h} Saat`;');

fs.writeFileSync('src/app/panel/billing/page.tsx', content, 'utf8');
console.log('Fixed missing backticks in billing page!');
