const fs = require('fs');
let content = fs.readFileSync('src/app/panel/admin/tenants/page.tsx', 'utf8');
const match = content.match(/.*?\.map\(.*?=>.*?\{/g);
if (match) console.log(match.join('\n'));
