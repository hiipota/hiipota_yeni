import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const superAdmin = await prisma.user.findUnique({ where: { email: 'admin@teknopark.com' } });
  if (superAdmin) {
     await prisma.user.update({ where: { id: superAdmin.id }, data: { email: 'root@hiipota.com' }});
     await prisma.employee.updateMany({ where: { userId: superAdmin.id }, data: { email: 'root@hiipota.com' }});
     console.log('Super Admin renamed to root@hiipota.com');
  }

  const tenant = await prisma.tenant.findFirst({ where: { name: 'Tekno Park' }});
  if (!tenant) return console.log('Tenant not found');

  const user = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: 'COMPANY_ADMIN' }});
  if (user) {
    await prisma.user.update({ where: { id: user.id }, data: { email: 'admin@teknopark.com', username: 'Hasan Karabasan' }});
    const emp = await prisma.employee.findFirst({ where: { userId: user.id }});
    if (emp) {
      await prisma.employee.update({ where: { id: emp.id }, data: { firstName: 'Hasan', lastName: 'Karabasan', email: 'admin@teknopark.com' }});
      console.log('Updated User and Employee for Tekno Park: admin@teknopark.com / Hasan Karabasan');
    }
  }
}
main().catch(console.error).finally(() => prisma.$disconnect());
