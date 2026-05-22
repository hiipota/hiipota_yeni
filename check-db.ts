import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("--- Tenant Check ---");
  const tenants = await prisma.tenant.findMany({
    select: { id: true, name: true }
  });
  console.log("Tenants:", tenants);

  const teknoPark = tenants.find(t => t.name === "Tekno Park");
  if (teknoPark) {
    console.log(`\n--- Employees for ${teknoPark.name} (${teknoPark.id}) ---`);
    const employees = await prisma.employee.findMany({
      where: { tenantId: teknoPark.id },
      select: { id: true, firstName: true, lastName: true, email: true }
    });
    console.log("Employee count:", employees.length);
    console.log("Employees:", employees.slice(0, 5));
  } else {
    console.log("\nTekno Park tenant not found.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
