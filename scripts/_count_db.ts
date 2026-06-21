import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const [employees, users, tenants, mailTemplates, departments, leaveRequests] =
    await Promise.all([
      prisma.employee.count(),
      prisma.user.count(),
      prisma.tenant.count(),
      prisma.unifiedMailTemplate.count(),
      prisma.department.count(),
      prisma.leaveRequest.count(),
    ]);

  console.log(
    JSON.stringify(
      { employees, users, tenants, mailTemplates, departments, leaveRequests },
      null,
      2
    )
  );
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
