const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function setupTestUsers() {
  const passwordHash = await bcrypt.hash("Demo123!", 10);
  
  const targetUsers = [
    { email: "emp9_teknopark@hiipota.com", firstName: "Zeynep", lastName: "Kurt", tenantId: "teknopark" },
    { email: "emp10_teknopark@hiipota.com", firstName: "Hakan", lastName: "Özdemir", tenantId: "teknopark" }
  ];

  const results = [];

  for (const info of targetUsers) {
    // Check if employee exists to get correct tenantId if "teknopark" is just a label
    const employee = await prisma.employee.findFirst({
      where: { email: info.email }
    });

    if (!employee) {
      console.log(`Employee not found for ${info.email}`);
      continue;
    }

    let user = await prisma.user.findUnique({
      where: { email: info.email }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: info.email,
          username: info.email,
          firstName: info.firstName,
          lastName: info.lastName,
          passwordHash: passwordHash,
          role: "EMPLOYEE",
          tenantId: employee.tenantId,
          isAlsoEmployee: true
        }
      });
      console.log(`Created user for ${info.email}`);
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: passwordHash }
      });
      console.log(`Updated password for ${info.email}`);
    }

    // Link employee to user if not linked
    if (employee.userId !== user.id) {
       await prisma.employee.update({
         where: { id: employee.id },
         data: { userId: user.id }
       });
    }

    results.push({
      name: `${info.firstName} ${info.lastName}`,
      email: info.email,
      username: info.email,
      password: "Demo123!"
    });
  }

  console.log("FINAL_RESULTS:" + JSON.stringify(results));
}

setupTestUsers()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
