const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const logId = `sl_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
  const userId = "cmp2sga7v0004z36ov9tjuzvh";
  const tenantId = "cmp2sga6z0000z36o7bpor67b";
  const email = "superadmin@hiipota.com";
  const name = "Süper Admin";

  try {
    const res = await prisma.$executeRaw`
      INSERT INTO SessionLog (id, userId, tenantId, username, firstName, lastName, loginAt, lastSeenAt, status, lastModule, minutesActive)
      VALUES (${logId}, ${userId}, ${tenantId}, ${email}, ${name}, '', datetime('now'), datetime('now'), 'ACTIVE', '/panel', 0)
    `;
    console.log('Execute raw result:', res);
  } catch (e) {
    console.error('Execute raw failed:', e);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
