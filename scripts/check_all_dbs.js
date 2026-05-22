import { PrismaClient } from "@prisma/client";
import { execSync } from "child_process";

async function checkDb(path) {
  try {
    process.env.DATABASE_URL = `file:${path}`;
    const prisma = new PrismaClient();
    const count = await prisma.tenant.count();
    const empCount = await prisma.employee.count();
    await prisma.$disconnect();
    return { count, empCount };
  } catch (e) {
    return { error: e.message };
  }
}

async function main() {
  const rootDb = "./dev.db";
  const prismaDb = "./prisma/dev.db";

  console.log("Root DB:", await checkDb(rootDb));
  console.log("Prisma DB:", await checkDb(prismaDb));
}

main();
