import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
  const tenantId = "cmome3lpy0000mww1hv24hi5u"; // Tekno Park ID
  const emps = await prisma.employee.findMany({
    where: { tenantId, employmentStatus: "ACTIVE" },
    select: { firstName: true, lastName: true, email: true, department: true, title: true, phone: true, hireDate: true },
    take: 500,
  });
  console.log("Employees found:", emps.length);
  if (emps.length > 0) {
    console.log("First employee:", emps[0]);
  }
}
main();
