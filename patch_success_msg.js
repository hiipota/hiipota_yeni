const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');
let content = fs.readFileSync(p, 'utf8');

// The problematic string
content = content.replace(/T\uFFFDm \uFFFDirketler ba\uFFFDar\uFFFDyla g\uFFFDncellendi/g, 'Tum sirketler basariyla guncellendi');
content = content.replace(/Tm irketler baaryla gncellendi/g, 'Tum sirketler basariyla guncellendi');
// Catch-all
content = content.replace(/return NextResponse\.json\(\{ success: true, message: ".*?" \}\);/, 'return NextResponse.json({ success: true, message: "Tum sirketler basariyla guncellendi" });');

fs.writeFileSync(p, content, 'utf8');
console.log("Fixed the success message string.");
