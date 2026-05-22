const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  console.log('announcementLike:', typeof prisma.announcementLike);
  console.log('announcementComment:', typeof prisma.announcementComment);
  console.log('announcementLog:', typeof prisma.announcementLog);
  await prisma.$disconnect();
}

test();
