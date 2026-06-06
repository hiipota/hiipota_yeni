const fs = require('fs');
let content = fs.readFileSync('src/app/panel/admin/tenants/page.tsx', 'utf8');
const lines = content.split('\n');
let rowStart = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('tenants.map((t)')) {
    rowStart = i;
    break;
  }
}
if (rowStart !== -1) {
  for (let i = rowStart; i < rowStart + 30; i++) {
    console.log(lines[i]);
  }
} else {
  console.log("Could not find tenants.map");
}
