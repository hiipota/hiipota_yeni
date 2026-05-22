import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const tenant = await prisma.tenant.findUnique({ where: { slug: "tekno-park" } });
  if (!tenant) { console.log("Tenant NOT FOUND"); return; }
  const emp = await prisma.employee.findFirst({ where: { tenantId: tenant.id } });
  console.log("Detailed Employee Data:", emp);
}
main().catch(console.error).finally(() => prisma.$disconnect());
