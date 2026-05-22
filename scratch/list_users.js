
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    include: {
      tenant: true
    },
    take: 20
  });

  console.log('--- USER LIST ---');
  console.log('Username | First Name | Last Name | Company (Tenant)');
  console.log('----------------------------------------------------');
  users.forEach(user => {
    console.log(`${user.username} | ${user.firstName || '-'} | ${user.lastName || '-'} | ${user.tenant ? user.tenant.name : 'System Admin'}`);
  });
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
