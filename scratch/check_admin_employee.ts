import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const otherAdminId = "cmome3lq90002mww1dyfq4wlm";
  const employee = await prisma.employee.findUnique({
    where: { userId: otherAdminId }
  });
  
  if (employee) {
    console.log("Other admin has employee record:", employee.id);
  } else {
    console.log("Other admin has NO employee record.");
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
