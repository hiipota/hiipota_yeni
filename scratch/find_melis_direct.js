
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function findMelis() {
  const email = "melis.yilmaz@teknopark.com";
  const user = await prisma.user.findUnique({
    where: { email },
    select: { email: true, username: true, role: true, firstName: true, lastName: true, passwordHash: true }
  });
  if (user) {
    console.log("Found User:", JSON.stringify(user, null, 2));
  } else {
    console.log("User NOT FOUND");
    // Try searching by username too
    const userByUsername = await prisma.user.findUnique({
       where: { username: email }
    });
    if (userByUsername) {
       console.log("Found User by Username:", JSON.stringify(userByUsername, null, 2));
    } else {
       console.log("Still NOT FOUND");
    }
  }
}

findMelis()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
