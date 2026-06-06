const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function fix() {
  const tenants = await prisma.tenant.findMany();
  
  for (const t of tenants) {
    if (t.employeeFieldsConfig) {
      if (t.employeeFieldsConfig.includes('\uFFFD') || t.employeeFieldsConfig.includes('alma Modeli')) {
        let fixedConfig = t.employeeFieldsConfig.replace(/\uFFFD*al\uFFFD*ma Modeli/g, 'Çalışma Modeli');
        fixedConfig = fixedConfig.replace(/alma Modeli/g, 'Çalışma Modeli');
        
        await prisma.tenant.update({
          where: { id: t.id },
          data: { employeeFieldsConfig: fixedConfig }
        });
        console.log('Fixed tenant config for ID:', t.id);
      }
    }
  }
  
  await prisma.$disconnect();
}

fix();
