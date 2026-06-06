const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// 1. DashboardStats.tsx'i güncelle
let dashContent = fs.readFileSync('src/components/DashboardStats.tsx', 'utf8');
if (dashContent.includes('Hiipota Strategic Intelligence • Veri Güvenliği Aktif')) {
    dashContent = dashContent.replace('Hiipota Strategic Intelligence • Veri Güvenliği Aktif', 'Hiipota Yönetim Sistemi');
    fs.writeFileSync('src/components/DashboardStats.tsx', dashContent, 'utf8');
    console.log("DashboardStats.tsx güncellendi.");
} else {
    console.log("İlgili metin DashboardStats.tsx içinde bulunamadı.");
}

// 2. Süper admin ismini güncelle
async function updateAdmin() {
    try {
        const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" } });
        if (admins.length > 0) {
            for (const admin of admins) {
                await prisma.user.update({
                    where: { id: admin.id },
                    data: { firstName: "Orkun", lastName: "" }
                });
                
                // Eğer çalışansa (employee objesi varsa) onu da güncelle
                await prisma.employee.updateMany({
                    where: { userId: admin.id },
                    data: { firstName: "Orkun", lastName: "" }
                }).catch(() => {});
            }
            console.log("Super admin(ler) 'Orkun' olarak güncellendi.");
        } else {
            console.log("SUPER_ADMIN bulunamadı.");
        }
    } catch(err) {
        console.error("Prisma hatası:", err);
    } finally {
        await prisma.$disconnect();
    }
}
updateAdmin();
