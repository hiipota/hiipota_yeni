import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@teknopark.com";
  console.log(`Checking specifically for user with email or username: ${email}`);
  
  const userByEmail = await prisma.user.findFirst({
    where: {
      OR: [
        { email: email },
        { username: email }
      ]
    }
  });

  if (userByEmail) {
    console.log("User found:", JSON.stringify(userByEmail, null, 2));
  } else {
    console.log("User NOT found.");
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
