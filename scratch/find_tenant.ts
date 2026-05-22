
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany();
  console.log(JSON.stringify(tenants.map(t => ({ id: t.id, name: t.name })), null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
