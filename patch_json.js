const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

content = content.replace(
  'const currentSettings = JSON.parse(tenant.settingsJson || "{}");',
  'let currentSettings = {}; try { currentSettings = JSON.parse(tenant.settingsJson || "{}"); } catch (e) { console.error("JSON parse error for tenant", tenant.id, e); }'
);

content = content.replace(
  'const currentSettings = JSON.parse(tenant?.settingsJson || "{}");',
  'let currentSettings = {}; try { currentSettings = JSON.parse(tenant?.settingsJson || "{}"); } catch (e) { console.error("JSON parse error for tenant", tenant?.id, e); }'
);

fs.writeFileSync(p, content, 'utf8');
console.log("Added try-catch to JSON.parse");
