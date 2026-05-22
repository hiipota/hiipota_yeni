const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const superadmin = await prisma.user.findFirst({
    where: { email: { contains: 'superadmin' } }
  });
  if (superadmin) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: superadmin.tenantId || '' }
    });
    console.log('Superadmin tenant:', tenant);
  } else {
    console.log('Superadmin not found.');
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
