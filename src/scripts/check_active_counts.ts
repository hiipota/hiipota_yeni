import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      employees: {
        where: { employmentStatus: "ACTIVE" },
        select: { id: true }
      }
    }
  });
  
  console.log("Active Employees per Tenant:");
  tenants.forEach(t => {
    console.log(`${t.name}: ${t.employees.length}`);
  });

  const totalActive = await prisma.employee.count({ where: { employmentStatus: "ACTIVE" } });
  console.log("\nTotal Active:", totalActive);
}

main();
