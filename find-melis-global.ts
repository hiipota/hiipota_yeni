import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("--- Global Search for Melis ---");
  const employees = await prisma.employee.findMany({
    where: { 
      OR: [
        { firstName: { contains: "Melis" } },
        { lastName: { contains: "Melis" } }
      ]
    },
    include: { tenant: true }
  });
  
  if (employees.length > 0) {
    console.log(`Found ${employees.length} Melis:`);
    employees.forEach(e => {
      console.log(`- ${e.firstName} ${e.lastName} (Company: ${e.tenant.name}, ID: ${e.id}, TenantID: ${e.tenantId})`);
    });
  } else {
    console.log("No employee named Melis found in any company.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
