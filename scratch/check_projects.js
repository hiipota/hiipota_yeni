const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const count = await prisma.proje.count();
    console.log('Project count:', count);
    const projects = await prisma.proje.findMany({
      include: {
        olusturucu: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { gorevler: true } }
      }
    });
    console.log('Projects:', JSON.stringify(projects, null, 2));
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await prisma.$disconnect();
  }
}

main();
