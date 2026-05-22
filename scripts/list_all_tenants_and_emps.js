import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const tenants = await prisma.tenant.findMany({ select: { slug: true } });
  console.log("Tenants found (" + tenants.length + "):");
  console.log(tenants.map(t => t.slug).join(", "));
  const empCount = await prisma.employee.count();
  console.log("Total employees:", empCount);
}
main().finally(() => prisma.$disconnect());
