const fs = require('fs');

let routeContent = fs.readFileSync('src/app/api/employees/route.ts', 'utf8');

if (routeContent.includes('const sortBy = searchParams.get("sortBy") ?? "createdAt";')) {
    routeContent = routeContent.replace(
        'const sortBy = searchParams.get("sortBy") ?? "createdAt";',
        'let sortBy = searchParams.get("sortBy") ?? "createdAt";'
    );
    fs.writeFileSync('src/app/api/employees/route.ts', routeContent, 'utf8');
    console.log("route.ts dosyası düzeltildi: const sortBy, let sortBy olarak değiştirildi.");
} else {
    console.log("Aranan satır bulunamadı!");
}
