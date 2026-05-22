const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- CREATING TEST LOG ---');
  try {
    const newLog = await prisma.sessionLog.create({
      data: {
        userId: 'test-user-id',
        tenantId: 'test-tenant-id',
        username: 'melis_test',
        firstName: 'Melis',
        lastName: 'Test',
        status: 'ACTIVE',
        lastModule: '/panel',
        ipAddress: '127.0.0.1',
        userAgent: 'test-ua'
      }
    });
    console.log('Created:', newLog.id);
  } catch (e) {
    console.error('Create failed:', e);
  }

  const logs = await prisma.sessionLog.findMany();
  console.log('Current logs count:', logs.length);
}

main().catch(console.error).finally(() => prisma.$disconnect());
