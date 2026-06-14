const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

content = content.replace(/Tenant ID bulunamad\uFFFD/g, "Tenant ID bulunamadı");
content = content.replace(/Sadece y\uFFFDneticiler ayarlar\uFFFD de\uFFFD\uFFFDtirebilir/g, "Sadece yöneticiler ayarları değiştirebilir");
content = content.replace(/Sadece yneticiler ayarlar deitirebilir/g, "Sadece yöneticiler ayarları değiştirebilir");

fs.writeFileSync(p, content, 'utf8');
console.log("Encoding fixed with unicode chars.");
