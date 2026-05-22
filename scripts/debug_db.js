import { PrismaClient } from "@prisma/client";
import path from "path";
const prisma = new PrismaClient();
async function main() {
  console.log("Database URL (env):", process.env.DATABASE_URL);
  const tenants = await prisma.tenant.findMany({ select: { slug: true } });
  console.log("Tenants found:", tenants.length);
  console.log("Current working directory:", process.cwd());
}
main().finally(() => prisma.$disconnect());
