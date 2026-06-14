const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

// Replace everything between if (!targetTenantId && !applyAll) { and }
content = content.replace(/if \(!targetTenantId && !applyAll\) \{\s*return NextResponse\.json\(\{ error: [^}]+\}, \{ status: 400 \}\);\s*\}/, `if (!targetTenantId && !applyAll) {
    return NextResponse.json({ error: "Tenant ID bulunamadi" }, { status: 400 });
  }`);

// Replace everything between if (session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") { and }
content = content.replace(/if \(session\.user\.role !== "COMPANY_ADMIN" && session\.user\.role !== "SUPER_ADMIN"\) \{\s*return NextResponse\.json\(\{ error: [^}]+\}, \{ status: 403 \}\);\s*\}/, `if (session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece yoneticiler ayarlari degistirebilir" }, { status: 403 });
  }`);

fs.writeFileSync(p, content, 'utf8');
console.log("Encoding finally fixed.");
