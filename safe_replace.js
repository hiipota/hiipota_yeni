const fs = require('fs');
let wp = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');
const o1 = fs.readFileSync('old1.txt', 'utf8');
const n1 = fs.readFileSync('new1.txt', 'utf8');
const o2 = fs.readFileSync('old2.txt', 'utf8');
const n2 = fs.readFileSync('new2.txt', 'utf8');

wp = wp.replace(o1, n1);
wp = wp.replace(o2, n2);

fs.writeFileSync('src/components/WidgetModalPanels.tsx', wp, 'utf8');
console.log('REPLACED_SAFELY');
