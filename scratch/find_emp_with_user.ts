import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park
  
  const empWithUser = await prisma.employee.findFirst({
    where: { tenantId, NOT: { userId: null } },
    include: { user: true }
  });
  
  console.log("Employee with user:", JSON.stringify(empWithUser, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
