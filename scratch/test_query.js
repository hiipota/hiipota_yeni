const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

async function main() {
  const email = 'superadmin@hiipota.com';
  const password = 'Demo123!';
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: email },
        { username: email }
      ]
    },
    include: { tenant: true }
  });
  console.log('User object found:', JSON.stringify(user, null, 2));
  if (user) {
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    console.log('Password valid:', isPasswordValid);
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
