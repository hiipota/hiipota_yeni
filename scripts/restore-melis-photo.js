const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const email = "melis.yilmaz@teknopark.com";
  const photoUrl = `https://i.pravatar.cc/150?u=${email}`;
  
  await prisma.employee.updateMany({
    where: { email },
    data: { photoUrl }
  });

  console.log(`Restored Melis Yılmaz's photo to: ${photoUrl}`);
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
