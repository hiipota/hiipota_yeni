const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

// Fix the syntax error
content = content.replace("  }, { status: 400 });\r\n  }", "  }");
content = content.replace("  }, { status: 400 });\n  }", "  }");
content = content.replace("Tenant ID bulunamad", "Tenant ID bulunamadı");
content = content.replace("Sadece yneticiler ayarlar deitirebilir", "Sadece yöneticiler ayarları değiştirebilir");

fs.writeFileSync(p, content, 'utf8');
console.log("Syntax error fixed.");
