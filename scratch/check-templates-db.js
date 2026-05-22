const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  console.log('--- All Templates ---');
  const all = await prisma.workflowTemplate.findMany({
    include: { steps: true, tenant: true }
  });
  all.forEach(t => {
    console.log('Template:', t.name, 'Type:', t.type, 'Tenant:', t.tenant ? t.tenant.name : 'GLOBAL', 'Steps Count:', t.steps.length);
  });
}
main().catch(console.error).finally(() => prisma.disconnect);
