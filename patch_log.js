const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

content = content.replace(
  'const applyAll = searchParams.get("applyAll") === "true" && session.user.role === "SUPER_ADMIN";',
  'const applyAll = searchParams.get("applyAll") === "true" && session.user.role === "SUPER_ADMIN";\n  console.log("PATCH request received. applyAll:", applyAll, "tenantId param:", searchParams.get("tenantId"));'
);

content = content.replace(
  'return NextResponse.json({ error: "Tenant ID bulunamadi" }, { status: 400 });',
  'console.log("Failing with Tenant ID bulunamadi"); return NextResponse.json({ error: "Tenant ID bulunamadi" }, { status: 400 });'
);

content = content.replace(
  'return NextResponse.json({ error: "Gncelleme hatas" }, { status: 500 });',
  'console.error("Gncelleme hatas:", error); return NextResponse.json({ error: "Gncelleme hatas" }, { status: 500 });'
);

content = content.replace(
  'return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });',
  'console.error("Güncelleme hatası:", error); return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });'
);

fs.writeFileSync(p, content, 'utf8');
console.log("Added logging.");
