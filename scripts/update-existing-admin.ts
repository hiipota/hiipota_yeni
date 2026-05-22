import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const existing = await prisma.user.findUnique({ where: { email: 'admin@teknopark.com' } });
  if (existing) {
    console.log('Found existing admin: ', existing);
    await prisma.user.update({ where: { id: existing.id }, data: { username: 'Hasan Karabasan' }});
    const emp = await prisma.employee.findFirst({ where: { userId: existing.id }});
    if (emp) {
       await prisma.employee.update({ where: { id: emp.id }, data: { firstName: 'Hasan', lastName: 'Karabasan' }});
       console.log('Employee updated to Hasan Karabasan');
    }
  } else {
     console.log('Not found');
  }
}
main().catch(console.error).finally(() => prisma.$disconnect());
