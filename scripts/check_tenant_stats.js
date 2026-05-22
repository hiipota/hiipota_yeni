import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const stats = await prisma.tenant.findMany({
    select: {
      slug: true,
      _count: {
        select: { employees: true }
      }
    }
  });
  console.log(JSON.stringify(stats, null, 2));
}
main().finally(() => prisma.$disconnect());
