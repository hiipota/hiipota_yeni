const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function findEmployees() {
  const employees = await prisma.employee.findMany({
    where: {
      OR: [
        { firstName: { contains: "Hakan" } },
        { firstName: { contains: "Zeynep" } }
      ]
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      user: {
        select: {
          id: true,
          username: true,
          email: true
        }
      }
    }
  });
  console.log(JSON.stringify(employees, null, 2));
}

findEmployees()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
