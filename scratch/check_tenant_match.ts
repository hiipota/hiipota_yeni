import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const userEmail = "admin@teknopark.com";
  const user = await prisma.user.findFirst({
    where: { email: userEmail }
  });

  if (!user) {
    console.log("User not found.");
    return;
  }

  console.log(`User tenantId: [${user.tenantId}]`);

  const firstEmployee = await prisma.employee.findFirst({
    where: { tenantId: user.tenantId! }
  });

  if (firstEmployee) {
    console.log(`First Employee found with this tenantId: ${firstEmployee.firstName} ${firstEmployee.lastName}`);
  } else {
    console.log("NO Employees found with this tenantId.");
  }

  const allTenantIds = await prisma.tenant.findMany({ select: { id: true, name: true } });
  console.log("Available Tenants:", JSON.stringify(allTenantIds, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
