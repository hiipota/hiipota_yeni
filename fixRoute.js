const fs = require('fs');
let routeContent = fs.readFileSync('src/app/api/employees/route.ts', 'utf8');

if (routeContent.includes('let orderBy: any = {};')) {
    routeContent = routeContent.replace(
        'let orderBy: any = {};',
        'let orderBy: any = {};\n    if (sortBy === "company") sortBy = "tenant.name";'
    );
    fs.writeFileSync('src/app/api/employees/route.ts', routeContent, 'utf8');
    console.log("route.ts dosyası localStorage uyumluluğu için başarıyla düzeltildi.");
}
