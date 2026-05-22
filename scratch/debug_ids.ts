import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "TeknoPark" } }
  });

  if (!tenant) return;

  const employee = await prisma.employee.findFirst({
    where: { tenantId: tenant.id, lastName: "Yılmaz" },
    include: {
      firstManager: true,
      reportingManager: true,
      leaveApprover1: true,
      leaveApprover2: true
    }
  });

  console.log("Melis Yılmaz's Manager IDs in DB:");
  console.log({
    firstManagerId: employee?.firstManagerId,
    reportingManagerId: employee?.reportingManagerId,
    leaveApprover1Id: employee?.leaveApprover1Id,
    leaveApprover2Id: employee?.leaveApprover2Id
  });

  console.log("Available Employees in DB:");
  const all = await prisma.employee.findMany({ where: { tenantId: tenant.id }, select: { id: true, firstName: true, lastName: true } });
  console.table(all);
}

main().catch(console.error).finally(() => prisma.$disconnect());
