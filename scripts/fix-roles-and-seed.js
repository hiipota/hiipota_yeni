const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Demo123!", 10);

  // 1. Şirketleri (Tenants) Bul veya Oluştur
  let hiipotaTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Hiipota" } } });
  if (!hiipotaTenant) {
     hiipotaTenant = await prisma.tenant.create({ data: { name: "Hiipota", slug: "hiipota" } });
  }

  let teknoparkTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Teknopark" } } });
  if (!teknoparkTenant) {
     teknoparkTenant = await prisma.tenant.create({ data: { name: "Teknopark", slug: "teknopark" } });
  }

  // 2. Tüm şirketler için CRM modülünü aktif et
  const allTenants = await prisma.tenant.findMany();
  for (const t of allTenants) {
    let modules = [];
    try { modules = JSON.parse(t.activeModules || "[]"); } catch(e) {}
    if (!modules.includes("crm")) {
      modules.push("crm");
      await prisma.tenant.update({
        where: { id: t.id },
        data: { activeModules: JSON.stringify(modules) }
      });
    }
  }

  // 3. Kullanıcıları Doğru Rollerle (`SUPER_ADMIN`, `COMPANY_ADMIN`) Güncelle
  const users = [
    { username: "root", email: "root@hiipota.com", role: "SUPER_ADMIN", tenantId: hiipotaTenant.id },
    { username: "superadmin", email: "superadmin@hiipota.com", role: "SUPER_ADMIN", tenantId: hiipotaTenant.id },
    { username: "melis", email: "melis.yilmaz@teknopark.com", role: "COMPANY_ADMIN", tenantId: teknoparkTenant.id },
    { username: "admin", email: "admin@teknopark.com", role: "COMPANY_ADMIN", tenantId: teknoparkTenant.id },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: { 
        role: u.role, 
        passwordHash, 
        tenantId: u.tenantId,
        email: u.email
      },
      create: {
        username: u.username,
        email: u.email,
        passwordHash,
        role: u.role,
        tenantId: u.tenantId
      },
    });
    console.log(`Kullanıcı Güncellendi: ${u.username} (${u.role})`);
  }

  // 4. Teknopark için 30 Örnek CRM Datası Oluştur (Eğer yoksa)
  const leadCount = await prisma.crmLead.count({ where: { tenantId: teknoparkTenant.id } });
  if (leadCount < 5) {
    const adminUser = await prisma.user.findUnique({ where: { username: "admin" } });
    console.log("Teknopark için örnek datalar oluşturuluyor...");
    for (let i = 1; i <= 30; i++) {
      await prisma.crmLead.create({
        data: {
          tenantId: teknoparkTenant.id,
          companyName: `TeknoGirişim ${i} Ltd.`,
          contactPerson: `Girişimci ${i}`,
          status: i % 5 === 0 ? "WON" : "NEW",
          potentialValue: Math.floor(Math.random() * 100000) + 5000,
          assignedToId: adminUser.id,
          source: "WEB",
          industry: "Teknoloji",
          address: "Teknopark İstanbul"
        }
      });
    }
  }

  console.log("Sistem başarıyla güncellendi. Artık login olduğunuzda tüm menüleri görmeniz gerekir.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
