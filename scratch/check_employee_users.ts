import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park
  
  const total = await prisma.employee.count({ where: { tenantId } });
  const withUser = await prisma.employee.count({ where: { tenantId, NOT: { userId: null } } });
  const withoutUser = await prisma.employee.count({ where: { tenantId, userId: null } });
  
  console.log(`Tenant: Tekno Park`);
  console.log(`Total Employees: ${total}`);
  console.log(`Employees with User ID: ${withUser}`);
  console.log(`Employees without User ID: ${withoutUser}`);

  const sampleWithoutUser = await prisma.employee.findMany({
    where: { tenantId, userId: null },
    take: 5
  });
  console.log("Sample Employees without User ID:", JSON.stringify(sampleWithoutUser, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
