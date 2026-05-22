import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("--- Searching for Melis in Tekno Park ---");
  const teknoPark = await prisma.tenant.findFirst({
    where: { name: "Tekno Park" }
  });

  if (teknoPark) {
    const melis = await prisma.employee.findFirst({
      where: { 
        tenantId: teknoPark.id,
        OR: [
          { firstName: { contains: "Melis" } },
          { lastName: { contains: "Melis" } }
        ]
      }
    });
    
    if (melis) {
      console.log("Found Melis:", melis);
    } else {
      console.log("Melis not found in Tekno Park.");
      
      // Check ALL employees in Tekno Park to see what names are there
      const all = await prisma.employee.findMany({
        where: { tenantId: teknoPark.id },
        select: { firstName: true, lastName: true }
      });
      console.log("All employees in Tekno Park:", all.map(e => `${e.firstName} ${e.lastName}`));
    }
  } else {
    console.log("Tekno Park not found.");
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
