const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fix() {
  const fields = await prisma.customFieldDefinition.findMany();
  console.log("Found fields:", fields.map(f => f.name));
  
  for (const field of fields) {
    if (field.name.includes('\uFFFD') || field.name.includes('alma Modeli')) {
      await prisma.customFieldDefinition.update({
        where: { id: field.id },
        data: { name: 'Çalışma Modeli' }
      });
      console.log('Fixed Çalışma Modeli (ID: ' + field.id + ')');
    }
  }
  await prisma.$disconnect();
}
fix();
