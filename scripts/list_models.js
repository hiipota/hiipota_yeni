import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const models = Object.keys(prisma).filter(k => !k.startsWith("_") && !k.startsWith("$"));
  console.log(JSON.stringify(models, null, 2));
}
main().finally(() => prisma.$disconnect());
