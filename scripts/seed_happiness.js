const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log("No tenant found.");
    return;
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed

  const data = [
    {
      firstName: "Ahmet",
      lastName: "Kutlu",
      email: "ahmet.kutlu@example.com",
      birthDate: new Date(1990, month, now.getDate()), // Today
      hireDate: new Date(year - 3, month, 10),
      tenantId: tenant.id,
      employmentStatus: "ACTIVE",
      department: "Yazılım"
    },
    {
      firstName: "Selin",
      lastName: "Işık",
      email: "selin.isik@example.com",
      birthDate: new Date(1992, month - 1, 15),
      hireDate: new Date(year - 5, month, now.getDate() + 1), // Anniversary Tomorrow
      tenantId: tenant.id,
      employmentStatus: "ACTIVE",
      department: "Pazarlama"
    },
    {
      firstName: "Can",
      lastName: "Demir",
      email: "can.demir@example.com",
      birthDate: new Date(1988, month, now.getDate() + 2), // Birthday soon
      hireDate: new Date(year - 2, month - 2, 20),
      tenantId: tenant.id,
      employmentStatus: "ACTIVE",
      department: "İK"
    }
  ];

  for (const item of data) {
    await prisma.employee.upsert({
      where: { email: item.email },
      update: item,
      create: item
    });
  }

  console.log(`Mutluluk Köşesi için 3 adet veri örneği ${tenant.name} şirketine eklendi.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
