import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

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
    await prisma.user.upsert({
      where: { username: u.username },
      update: { passwordHash, email: u.email, role: u.role, tenantId: u.tenantId },
      create: {
        ...u,
        passwordHash,
      },
    });
    console.log(`User created/updated: ${u.email} (Username: ${u.username})`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
