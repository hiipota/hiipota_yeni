import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Listing users with 'admin' in email or username...");
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { email: { contains: "admin" } },
        { username: { contains: "admin" } }
      ]
    },
    select: {
      id: true,
      email: true,
      username: true,
      role: true,
      firstName: true,
      lastName: true
    }
  });

  console.log("Matching users:", JSON.stringify(users, null, 2));

  if (users.length === 0) {
      console.log("No users matching 'admin' found. Listing all users (limited to 10)...");
      const allUsers = await prisma.user.findMany({
          take: 10,
          select: {
            id: true,
            email: true,
            username: true,
            role: true
          }
      });
      console.log("Sample users:", JSON.stringify(allUsers, null, 2));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
