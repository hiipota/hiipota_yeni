const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const adminUserId = "cmofk7llw00009p25x43lw2zk";
  const employee = await prisma.employee.findFirst({
    where: { userId: adminUserId }
  });
  
  if (employee) {
    await prisma.employee.update({
      where: { id: employee.id },
      data: { photoUrl: '/superman-logo.png' }
    });
    console.log(`Updated employee ${employee.id} (${employee.firstName})`);
  } else {
    console.log('No employee record found for Super Admin user ID');
    // Let's create one if it doesn't exist, to ensure they show up in lists
    const tenant = await prisma.tenant.findFirst();
    if (tenant) {
      await prisma.employee.create({
        data: {
          tenantId: tenant.id,
          userId: adminUserId,
          firstName: 'Süper',
          lastName: 'Admin',
          email: 'superadmin@hiipota.com',
          photoUrl: '/superman-logo.png',
          employmentStatus: 'ACTIVE',
          department: 'Yönetim'
        }
      });
      console.log('Created new employee record for Super Admin');
    }
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
