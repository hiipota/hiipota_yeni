import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park
  
  const total = await prisma.employee.count({ where: { tenantId } });
  const withUser = await prisma.employee.count({ where: { tenantId, NOT: { userId: null } } });
  const withoutUser = await prisma.employee.count({ where: { tenantId, userId: null } });
  
  console.log(`Tenant: Tekno Park`);
  console.log(`Total: ${total}`);
  console.log(`With User: ${withUser}`);
  console.log(`Without User: ${withoutUser}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
