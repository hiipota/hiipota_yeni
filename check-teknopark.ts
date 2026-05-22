import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const companyName = "TeknoPark Bilişim";
  console.log(`--- Checking ${companyName} ---`);
  const tenant = await prisma.tenant.findFirst({ where: { name: companyName } });
  
  if (tenant) {
    console.log(`Tenant Found: ${tenant.name} (${tenant.id})`);
    
    const employees = await prisma.employee.findMany({ where: { tenantId: tenant.id } });
    console.log(`Employee Count in ${companyName}: ${employees.length}`);
    
    const melisUser = await prisma.user.findFirst({ where: { email: "melis.yilmaz@teknopark.com" } });
    if (melisUser) {
      console.log("Melis User Details:", { id: melisUser.id, role: melisUser.role, tenantId: melisUser.tenantId });
      
      const melisEmployee = await prisma.employee.findFirst({ where: { userId: melisUser.id } });
      if (melisEmployee) {
        console.log("Melis Employee Found:", melisEmployee.id);
      } else {
        console.log("Melis has NO Employee record linked to her User ID.");
      }
    }
  } else {
    console.log(`${companyName} not found.`);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
