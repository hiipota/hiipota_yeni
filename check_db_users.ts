import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const users = await prisma.user.findMany();
  console.log('USERS:');
  console.table(users.map(u => ({id: u.id, email: u.email, role: u.role, name: u.firstName + ' ' + u.lastName})));
  
  const emps = await prisma.employee.findMany();
  console.log('EMPLOYEES:');
  console.table(emps.map(e => ({id: e.id, email: e.email, name: e.firstName + ' ' + e.lastName})));
}
main().finally(() => prisma.$disconnect());
