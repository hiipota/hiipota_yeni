const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.employee.findMany({
    select: { firstName: true, lastName: true, tenant: { select: { name: true } } },
    take: 20
  });
  console.log(JSON.stringify(employees, null, 2));
}

main().finally(() => prisma.$disconnect());
