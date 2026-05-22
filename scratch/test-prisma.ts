import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function test() {
  console.log("Keys on prisma:", Object.keys(prisma).filter(k => k.includes("visitor") || k.includes("Visitor")));
  await prisma.$disconnect();
}
test();
