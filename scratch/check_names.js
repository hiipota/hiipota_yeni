const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const employees = await prisma.employee.findMany({ select: { firstName: true, lastName: true } });
  const firsts = new Set(employees.map(e => e.firstName));
  const lasts = new Set(employees.map(e => e.lastName));
  console.log("First names:", Array.from(firsts));
  console.log("Last names:", Array.from(lasts));
}
main().catch(console.error).finally(() => prisma.$disconnect());
