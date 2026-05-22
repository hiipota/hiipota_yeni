const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.employee.findMany({
    orderBy: { createdAt: "asc" }
  });

  console.log(`${employees.length} personel için kod atanıyor...`);

  let startCode = 1001;
  for (const emp of employees) {
    await prisma.employee.update({
      where: { id: emp.id },
      data: { systemCode: startCode }
    });
    console.log(`${emp.firstName} ${emp.lastName} -> #${startCode}`);
    startCode++;
  }

  console.log("✅ Tüm personellere sistem kodları atandı.");
}

main().finally(() => prisma.$disconnect());
