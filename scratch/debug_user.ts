import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@teknopark.com";
  const user = await prisma.user.findFirst({
    where: { email },
    include: { tenant: true }
  });

  console.log("User Data:", JSON.stringify(user, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
