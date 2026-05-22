
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmome3lpy0000mww1hv24hi5u';
  const melis = await prisma.employee.findFirst({
    where: { 
      tenantId,
      firstName: { contains: 'Melis' }
    },
    include: { user: true }
  });
  console.log('Melis:', JSON.stringify(melis, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
