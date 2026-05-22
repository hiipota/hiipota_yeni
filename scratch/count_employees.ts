import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park
  const tenantName = "Tekno Park";
  
  console.log(`Counting employees for tenant: ${tenantName} (${tenantId})`);
  
  const count = await prisma.employee.count({
    where: { tenantId }
  });

  console.log(`Total employee count: ${count}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
