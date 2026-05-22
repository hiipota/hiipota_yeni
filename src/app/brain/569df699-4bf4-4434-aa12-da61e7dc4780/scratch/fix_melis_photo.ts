import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const photoUrl = "/uploads/employees/melis_yilmaz.png";
  
  // Update Employee
  const employee = await prisma.employee.update({
    where: { email: "melis.yilmaz@teknopark.com" },
    data: { photoUrl }
  });

  // Update User
  if (employee.userId) {
    await prisma.user.update({
      where: { id: employee.userId },
      data: { photoUrl }
    });
  }

  console.log("Updated Melis Yılmaz's photoUrl to:", photoUrl);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
