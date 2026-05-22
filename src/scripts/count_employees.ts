import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const totalEmployees = await prisma.employee.count();
  const activeEmployees = await prisma.employee.count({ where: { employmentStatus: "ACTIVE" } });
  const passiveEmployees = await prisma.employee.count({ where: { employmentStatus: "INACTIVE" } });
  
  console.log("Total Employees:", totalEmployees);
  console.log("Active Employees:", activeEmployees);
  console.log("Passive Employees:", passiveEmployees);
  
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      _count: {
        select: { employees: true }
      }
    }
  });
  
  console.log("\nTenants and their employee counts:");
  tenants.forEach(t => {
    console.log(`${t.name} (${t.id}): ${t._count.employees}`);
  });
}

main();
