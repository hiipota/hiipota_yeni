const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: {
      email: { contains: 'superadmin' }
    }
  });
  for (const u of users) {
    console.log(`ID: ${u.id}, Email: ${u.email}, Username: ${u.username}, Role: ${u.role}, TenantId: ${u.tenantId}, PasswordHash: ${u.passwordHash}, FailedAttempts: ${u.failedLoginAttempts}, LockedUntil: ${u.lockedUntil}`);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
