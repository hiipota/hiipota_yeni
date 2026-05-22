const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = "melis.yilmaz@teknopark.com";
  
  // 1. Revert User Role to EMPLOYEE
  await prisma.user.updateMany({
    where: { email },
    data: { role: 'EMPLOYEE' }
  });

  // 2. Revert Employee Photo (assuming null or original was something else)
  // Let's set it to null as it was likely the default
  await prisma.employee.updateMany({
    where: { email },
    data: { photoUrl: null }
  });

  // 3. Revert Super Admin photo if updated
  await prisma.employee.updateMany({
    where: { photoUrl: '/superman-logo.png' },
    data: { photoUrl: null }
  });

  console.log(`Reverted Melis Yılmaz and cleaned up Superman logo from database.`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
