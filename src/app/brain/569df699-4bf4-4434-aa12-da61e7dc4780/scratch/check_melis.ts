import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const employee = await prisma.employee.findFirst({
    where: {
      OR: [
        { firstName: { contains: "Melis" } },
        { email: { contains: "melis" } }
      ]
    },
    include: {
      user: true
    }
  });

  console.log("Employee Record:", JSON.stringify(employee, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
