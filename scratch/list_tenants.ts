import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Listing all tenants...");
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      slug: true
    }
  });

  console.log("Tenants:", JSON.stringify(tenants, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
