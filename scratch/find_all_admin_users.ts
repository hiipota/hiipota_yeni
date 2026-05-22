import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { email: "admin@teknopark.com" }
  });
  console.log("Users with email admin@teknopark.com:", JSON.stringify(users, null, 2));

  const usersByName = await prisma.user.findMany({
    where: { username: "admin@teknopark.com" }
  });
  console.log("Users with username admin@teknopark.com:", JSON.stringify(usersByName, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
