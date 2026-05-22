const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const fs = require('fs');

async function main() {
  const allLeads = await prisma.crmLead.findMany({
    take: 100,
    select: {
      id: true,
      companyName: true,
      tenantId: true,
      isDeleted: true
    }
  });

  const allTenants = await prisma.tenant.findMany({
    select: { id: true, name: true }
  });

  const allUsers = await prisma.user.findMany({
    where: { email: { contains: "@" } },
    select: { email: true, tenantId: true }
  });

  const dump = {
    leadsCount: allLeads.length,
    leads: allLeads,
    tenants: allTenants,
    users: allUsers
  };

  fs.writeFileSync('crm_dump.json', JSON.stringify(dump, null, 2));
  console.log("Veri dökümü crm_dump.json dosyasına yazıldı.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
