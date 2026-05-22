import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const ts = await prisma.tenant.findMany({
    where: { name: { contains: "Teknopark" } }
  });
  ts.forEach(t => console.log(`- ${t.name} (${t.id})`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
