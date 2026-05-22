import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "admin@teknopark.com";
  const employee = await prisma.employee.findUnique({
    where: { email }
  });

  if (employee) {
    console.log("Employee found with this email:", JSON.stringify(employee, null, 2));
  } else {
    console.log("No employee found with this email.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
