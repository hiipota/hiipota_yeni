import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@teknopark.com";
  const newPassword = "Demo123!";

  console.log(`Searching for user: ${email}`);
  const user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    console.error(`User with email ${email} not found.`);
    return;
  }

  console.log(`User found: ${user.firstName} ${user.lastName} (ID: ${user.id})`);
  
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(newPassword, salt);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: passwordHash,
      failedLoginAttempts: 0,
      lockedUntil: null
    }
  });

  console.log(`Password for ${email} has been updated successfully to: ${newPassword}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
