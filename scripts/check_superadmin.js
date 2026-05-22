import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const superAdmins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" } });
  console.log(JSON.stringify(superAdmins, null, 2));
}
main().finally(() => prisma.$disconnect());
