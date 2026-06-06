const fs = require('fs');

let dashContent = fs.readFileSync('src/components/DashboardStats.tsx', 'utf8');

if (dashContent.includes('key: "company",')) {
    dashContent = dashContent.replace(/key:\s*"company",/g, 'key: "tenant.name",');
    fs.writeFileSync('src/components/DashboardStats.tsx', dashContent, 'utf8');
    console.log("DashboardStats.tsx içindeki company sütunları tenant.name olarak düzeltildi.");
} else {
    console.log("company key bulunamadı.");
}
