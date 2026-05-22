import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "TeknoPark" } }
  });

  if (!tenant) {
    console.log("Tenant not found");
    return;
  }

  const employees = await prisma.employee.findMany({
    where: { tenantId: tenant.id },
    select: {
      firstName: true,
      lastName: true,
      phone: true,
      nationalId: true,
      gender: true,
      birthDate: true
    }
  });

  console.log("Current Employees in Teknopark:");
  console.table(employees);
}

main().catch(console.error).finally(() => prisma.$disconnect());
