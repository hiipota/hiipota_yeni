import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const emps = await prisma.employee.findMany({ select: { email: true, firstName: true, lastName: true } });
  
  const domains = emps.reduce((acc, emp) => {
    const domain = emp.email ? emp.email.split('@')[1] : 'no-email';
    acc[domain] = (acc[domain] || 0) + 1;
    return acc;
  }, {});
  
  console.log('Employee domains count:', domains);
  
  const others = emps.filter(emp => {
     const domain = emp.email ? emp.email.split('@')[1] : 'no-email';
     return !['teknopark.com', 'globallojistik.com', 'global.com', 'yazilim.com'].includes(domain);
  });
  console.log('Other employees:', others);
}
main().finally(() => prisma.$disconnect());
