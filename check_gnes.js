const fs = require('fs');
let content = fs.readFileSync('src/components/WidgetModalPanels.tsx', 'utf8');

let match = content.match(/.{0,10}SİMSLASYONU VE ANALİZ.{0,10}/);
if (match) {
    console.log("FOUND 1:", match[0]);
}

let match2 = content.match(/.{0,10}SİMÜLASYONU VE ANALİZ.{0,10}/);
if (match2) {
    console.log("FOUND 2:", match2[0]);
}

let lines = content.split('\n');
for(let i=0; i<lines.length; i++) {
    if (lines[i].includes('SİMÜLASYONU') || lines[i].includes('SİMSLASYONU') || lines[i].includes('ANALİZ')) {
        console.log(`Line ${i+1}: ${lines[i]}`);
    }
}