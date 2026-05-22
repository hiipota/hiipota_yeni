import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log('No tenant found');
    return;
  }
  const user = await prisma.user.findFirst({ where: { tenantId: tenant.id } });
  if (!user) {
    console.log('No user found for tenant', tenant.id);
    return;
  }
  console.log(JSON.stringify({ tenantId: tenant.id, userId: user.id }));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
