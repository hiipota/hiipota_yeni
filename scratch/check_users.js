const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.findMany({
    include: { tenant: true }
  });
  console.log("Users in DB:", users.map(u => ({ username: u.username, role: u.role, tenant: u.tenant?.name })));
}

check();
