const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function updatePasswords() {
  const passwordHash = await bcrypt.hash("Demo123!", 10);
  
  const names = [
    { first: "Hakan", last: "Özdemir" },
    { first: "Zeynep", last: "Kurt" }
  ];

  const results = [];

  for (const name of names) {
    const user = await prisma.user.findFirst({
      where: {
        firstName: name.first,
        lastName: name.last
      }
    });

    if (user) {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash }
      });
      results.push({
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        username: user.username,
        role: user.role
      });
    }
  }

  console.log(JSON.stringify(results, null, 2));
}

updatePasswords()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
