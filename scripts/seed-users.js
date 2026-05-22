const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Demo123!", 10);

  // Ensure Hiipota Tenant exists
  let hiipotaTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Hiipota" } } });
  if (!hiipotaTenant) {
     hiipotaTenant = await prisma.tenant.create({ data: { name: "Hiipota", slug: "hiipota" } });
  }

  // Ensure Teknopark Tenant exists
  let teknoparkTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Teknopark" } } });
  if (!teknoparkTenant) {
     teknoparkTenant = await prisma.tenant.create({ data: { name: "Teknopark", slug: "teknopark" } });
  }

  const users = [
    { username: "root", email: "root@hiipota.com", firstName: "Root", lastName: "User", tenantId: hiipotaTenant.id, role: "SUPERADMIN" },
    { username: "superadmin", email: "superadmin@hiipota.com", firstName: "Super", lastName: "Admin", tenantId: hiipotaTenant.id, role: "SUPERADMIN" },
    { username: "melis", email: "melis.yilmaz@teknopark.com", firstName: "Melis", lastName: "Yılmaz", tenantId: teknoparkTenant.id, role: "ADMIN" },
    { username: "admin", email: "admin@teknopark.com", firstName: "Teknopark", lastName: "Admin", tenantId: teknoparkTenant.id, role: "ADMIN" },
  ];

  for (const u of users) {
    // Try to find by email first
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    
    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { 
          username: u.username,
          passwordHash, 
          role: u.role, 
          tenantId: u.tenantId,
          firstName: u.firstName,
          lastName: u.lastName
        },
      });
    } else {
      await prisma.user.create({
        data: {
          ...u,
          passwordHash,
        },
      });
    }
    console.log(`User processed: ${u.email}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
