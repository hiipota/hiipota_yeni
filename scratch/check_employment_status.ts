import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park
  
  const total = await prisma.employee.count({ where: { tenantId } });
  const active = await prisma.employee.count({ where: { tenantId, employmentStatus: "ACTIVE" } });
  
  console.log(`Tenant: Tekno Park`);
  console.log(`Total Employees: ${total}`);
  console.log(`Active Employees: ${active}`);

  const sample = await prisma.employee.findMany({
    where: { tenantId },
    take: 5,
    select: { id: true, firstName: true, lastName: true, employmentStatus: true }
  });
  console.log("Sample Employees:", JSON.stringify(sample, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
