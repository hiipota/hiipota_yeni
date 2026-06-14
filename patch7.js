const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

content = content.replace(/Tenant ID bulunamad/g, "Tenant ID bulunamadı");
content = content.replace(/Sadece yneticiler ayarlar deitirebilir/g, "Sadece yöneticiler ayarları değiştirebilir");

fs.writeFileSync(p, content, 'utf8');
console.log("Encoding fixed again.");
