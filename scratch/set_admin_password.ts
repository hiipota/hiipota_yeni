import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@teknopark.com";
  const password = "Demo123!";
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park

  console.log(`Setting password for ${email} to ${password}...`);

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await prisma.user.upsert({
    where: { username: email },
    update: {
      passwordHash,
      email: email,
      failedLoginAttempts: 0,
      lockedUntil: null
    },
    create: {
      username: email,
      email: email,
      passwordHash,
      role: "COMPANY_ADMIN",
      tenantId: tenantId,
      firstName: "Admin",
      lastName: "Teknopark"
    }
  });

  console.log(`User ${user.email} updated/created successfully.`);
  console.log(`ID: ${user.id}`);
  console.log(`Role: ${user.role}`);
  console.log(`Tenant ID: ${user.tenantId}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
