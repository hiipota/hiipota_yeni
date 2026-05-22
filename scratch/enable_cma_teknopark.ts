import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmoj1b8nu0001raypcz9ziggx';
  
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { activeModules: true, name: true }
  });

  if (!tenant) {
    console.log('Tenant not found');
    return;
  }

  console.log(`Current modules for ${tenant.name}:`, tenant.activeModules);

  let modules = JSON.parse(tenant.activeModules);
  if (!modules.includes('CMA')) {
    modules.push('CMA');
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { activeModules: JSON.stringify(modules) }
    });
    console.log('Added CMA to activeModules');
  } else {
    console.log('CMA is already active');
  }

  // Create CmaSirketAyar if it doesn't exist
  const cmaAyar = await prisma.cmaSirketAyar.upsert({
    where: { tenantId: tenantId },
    update: { karsilastirmaIzni: true },
    create: {
      tenantId: tenantId,
      karsilastirmaIzni: true
    }
  });

  console.log('CmaSirketAyar updated/created:', cmaAyar);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
