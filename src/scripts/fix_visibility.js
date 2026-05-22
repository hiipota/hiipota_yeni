const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { slug: "teknopark" } });
  if (!tenant) {
    console.error("Tenant bulunamadı!");
    return;
  }

  const adminEmail = "admin@teknopark.com";
  const passwordHash = await bcrypt.hash("123456", 10);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { tenantId: tenant.id, role: "SUPER_ADMIN" },
    create: {
      email: adminEmail,
      username: "admin",
      passwordHash: passwordHash,
      role: "SUPER_ADMIN",
      tenantId: tenant.id
    }
  });

  console.log(`✅ Admin hesabı hazır: ${adminEmail} / 123456`);
  console.log(`Şirket: ${tenant.name} (${tenant.id})`);
}

main().finally(() => prisma.$disconnect());
