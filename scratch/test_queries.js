const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  try {
    const count = await prisma.announcementLog.count({
      where: {
        isConfirmed: true
      }
    });
    console.log('Count:', count);
    
    const likes = await prisma.announcementLike.count();
    console.log('Likes:', likes);
    
    const comments = await prisma.announcementComment.count();
    console.log('Comments:', comments);
    
  } catch (err) {
    console.error('Error:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

test();
