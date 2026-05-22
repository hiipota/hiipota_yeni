const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function run() {
  const u = await prisma.user.findUnique({
    where: { email: 'superadmin@hiipota.com' }
  });
  if (!u) {
    console.log('User not found');
    return;
  }
  const isValid = await bcrypt.compare('Demo123!', u.passwordHash);
  console.log('Password is valid:', isValid);
  console.log('Hash in DB:', u.passwordHash);
  
  const manualHash = await bcrypt.hash('Demo123!', 10);
  console.log('Manual Hash:', manualHash);
  const isManualValid = await bcrypt.compare('Demo123!', manualHash);
  console.log('Is Manual Hash Valid:', isManualValid);
}

run().catch(console.error).finally(() => prisma.$disconnect());
