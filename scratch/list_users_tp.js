
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function listUsers() {
  const users = await prisma.user.findMany({
    where: { tenant: { slug: "tekno-park" } },
    select: { email: true, username: true, role: true, firstName: true, lastName: true }
  });
  console.log(JSON.stringify(users, null, 2));
}

listUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
