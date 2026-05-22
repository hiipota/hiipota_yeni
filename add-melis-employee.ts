import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "melis.yilmaz@teknopark.com";
  const tenantName = "TeknoPark Bilişim";
  
  console.log(`--- Adding ${email} to Personnel List ---`);
  
  const user = await prisma.user.findUnique({
    where: { email },
    include: { tenant: true }
  });

  if (!user) {
    console.log("User not found. Please create the user first.");
    return;
  }

  const existingEmployee = await prisma.employee.findFirst({
    where: { userId: user.id }
  });

  if (existingEmployee) {
    console.log("Employee record already exists for this user.");
    return;
  }

  const newEmployee = await prisma.employee.create({
    data: {
      tenantId: user.tenantId,
      userId: user.id,
      firstName: user.firstName || "Melis",
      lastName: user.lastName || "Yılmaz",
      email: user.email,
      title: "Teknoloji Sorumlusu",
      department: "Yazılım",
      employmentStatus: "ACTIVE",
      hireDate: new Date(),
    } as any
  });

  console.log("Success! Melis Yılmaz added to Employee table.");
  console.log("Employee ID:", newEmployee.id);
  console.log("Tenant Name:", user.tenant?.name);
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
