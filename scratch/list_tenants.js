
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function listTenants() {
  const tenants = await prisma.tenant.findMany({
    select: { id: true, name: true, slug: true }
  });
  console.log(JSON.stringify(tenants, null, 2));
}

listTenants()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
