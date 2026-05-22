const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function findUsers() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { firstName: { contains: "Hakan" } },
        { firstName: { contains: "Zeynep" } }
      ]
    },
    select: {
      id: true,
      email: true,
      username: true,
      firstName: true,
      lastName: true
    }
  });
  console.log(JSON.stringify(users, null, 2));
}

findUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
