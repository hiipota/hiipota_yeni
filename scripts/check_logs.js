import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.systemLog.count();
  console.log("SystemLog count:", count);
  const latest = await prisma.systemLog.findFirst({ orderBy: { createdAt: 'desc' } });
  console.log("Latest log:", latest);
}

main().catch(console.error).finally(() => prisma.$disconnect());
