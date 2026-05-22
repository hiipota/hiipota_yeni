const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = "melis.yilmaz@teknopark.com";
  
  // 1. Upgrade User Role
  await prisma.user.updateMany({
    where: { email },
    data: { role: 'SUPER_ADMIN' }
  });

  // 2. Update Employee Photo
  await prisma.employee.updateMany({
    where: { email },
    data: { photoUrl: '/superman-logo.png' }
  });

  console.log(`Melis Yılmaz upgraded to SUPER_ADMIN and photo updated to Superman logo.`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
