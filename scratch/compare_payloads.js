const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const superadmin = await prisma.user.findFirst({
    where: { email: { contains: 'superadmin' } },
    include: { tenant: true }
  });

  const employee = await prisma.user.findFirst({
    where: { email: { contains: 'melis' } },
    include: { tenant: true }
  });

  console.log('--- Superadmin User Details ---');
  if (superadmin) {
    for (const [key, val] of Object.entries(superadmin)) {
      const length = typeof val === 'string' ? val.length : (val ? JSON.stringify(val).length : 0);
      console.log(`User Field [${key}]: Type=${typeof val}, Length=${length}`);
    }
    if (superadmin.tenant) {
      console.log('\n--- Superadmin Tenant Details ---');
      for (const [key, val] of Object.entries(superadmin.tenant)) {
        const length = typeof val === 'string' ? val.length : (val ? JSON.stringify(val).length : 0);
        console.log(`Tenant Field [${key}]: Type=${typeof val}, Length=${length}`);
      }
    }
  }

  console.log('\n======================================\n');

  console.log('--- Employee User Details ---');
  if (employee) {
    for (const [key, val] of Object.entries(employee)) {
      const length = typeof val === 'string' ? val.length : (val ? JSON.stringify(val).length : 0);
      console.log(`User Field [${key}]: Type=${typeof val}, Length=${length}`);
    }
    if (employee.tenant) {
      console.log('\n--- Employee Tenant Details ---');
      for (const [key, val] of Object.entries(employee.tenant)) {
        const length = typeof val === 'string' ? val.length : (val ? JSON.stringify(val).length : 0);
        console.log(`Tenant Field [${key}]: Type=${typeof val}, Length=${length}`);
      }
    }
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
