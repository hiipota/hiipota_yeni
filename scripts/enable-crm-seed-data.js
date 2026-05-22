const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Enable CRM module for all tenants
  const tenants = await prisma.tenant.findMany();
  for (const tenant of tenants) {
    let modules = [];
    try {
      modules = JSON.parse(tenant.activeModules || "[]");
    } catch (e) {
      modules = [];
    }
    
    if (!modules.includes("crm")) {
      modules.push("crm");
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { activeModules: JSON.stringify(modules) }
      });
      console.log(`CRM enabled for tenant: ${tenant.name}`);
    }
  }

  // 2. Generate 30 mock leads for Teknopark
  const teknoparkTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Teknopark" } } });
  if (!teknoparkTenant) {
    console.error("Teknopark tenant not found!");
    return;
  }

  const adminUser = await prisma.user.findUnique({ where: { email: "admin@teknopark.com" } });
  if (!adminUser) {
    console.error("admin@teknopark.com not found!");
    return;
  }

  const industries = ["Yazılım", "Biyoteknoloji", "Savunma Sanayi", "Enerji", "E-Ticaret", "Fintech"];
  const statuses = ["NEW", "CONTACTED", "PROPOSAL_PREPARING", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];
  const priorities = ["NORMAL", "IMPORTANT", "CRITICAL"];
  const sources = ["WEB", "REFERANS", "FUAR", "LINKEDIN", "SOĞUK ARAMA"];

  console.log("Generating 30 leads for Teknopark...");
  
  for (let i = 1; i <= 30; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const priority = priorities[Math.floor(Math.random() * priorities.length)];
    const value = Math.floor(Math.random() * 500000) + 10000;
    
    await prisma.crmLead.create({
      data: {
        tenantId: teknoparkTenant.id,
        companyName: `TeknoGirişim ${i} Ltd. Şti.`,
        contactPerson: `Girişimci ${i}`,
        industry: industries[Math.floor(Math.random() * industries.length)],
        phone: `0555 111 22 ${i.toString().padStart(2, '0')}`,
        email: `contact${i}@teknogirisim${i}.com`,
        status: status,
        priority: priority,
        source: sources[Math.floor(Math.random() * sources.length)],
        potentialValue: value,
        score: Math.floor(Math.random() * 100),
        assignedToId: adminUser.id,
        address: `Teknopark İstanbul, No: ${i}, Pendik, İstanbul`,
        lastNote: i % 3 === 0 ? "Ön görüşme yapıldı, teklif bekleniyor." : "Aday takibi devam ediyor.",
        lastContactAt: new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000), // Last 10 days
      }
    });
  }

  console.log("Success: CRM enabled for all and 30 leads created for Teknopark.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
