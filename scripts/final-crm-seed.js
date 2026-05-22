const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Teknopark Şirketini ve Adminini Bul
  const teknoparkTenant = await prisma.tenant.findFirst({ where: { name: { contains: "Teknopark" } } });
  const adminUser = await prisma.user.findUnique({ where: { email: "admin@teknopark.com" } });

  if (!teknoparkTenant || !adminUser) {
    console.error("Teknopark veya Admin bulunamadı!");
    return;
  }

  // 2. Mevcut verileri temizle (Örnek data olduğu için temiz bir başlangıç yapalım)
  await prisma.crmLead.deleteMany({ where: { tenantId: teknoparkTenant.id } });
  console.log("Eski veriler temizlendi.");

  // 3. 30 Tane Yeni Premium Örnek Data Oluştur
  const industries = ["Yazılım", "Yapay Zeka", "Siber Güvenlik", "Fintech", "Sağlık Teknolojileri"];
  const statuses = ["NEW", "CONTACTED", "PROPOSAL_SENT", "WON"];
  const sources = ["LinkedIn", "Referans", "Web Sitesi", "Teknopark Etkinlik"];

  console.log("30 adet yeni aday oluşturuluyor...");
  for (let i = 1; i <= 30; i++) {
    await prisma.crmLead.create({
      data: {
        tenantId: teknoparkTenant.id,
        companyName: `Tekno-Partner ${i} A.Ş.`,
        contactPerson: `Yönetici ${i}`,
        industry: industries[i % industries.length],
        status: statuses[i % statuses.length],
        source: sources[i % sources.length],
        potentialValue: Math.floor(Math.random() * 200000) + 10000,
        assignedToId: adminUser.id,
        phone: `0212 555 ${1000 + i}`,
        email: `info@teknopartner${i}.com`,
        address: "Teknopark İstanbul Kampüsü, Pendik",
        lastNote: "Gelecek hafta toplantı planlandı.",
        priority: i % 10 === 0 ? "CRITICAL" : "NORMAL",
        score: Math.floor(Math.random() * 100)
      }
    });
  }

  // 4. CRM Modülünü Tüm Şirketler İçin Kesin Olarak Aktif Et
  const tenants = await prisma.tenant.findMany();
  for (const t of tenants) {
    let modules = [];
    try { modules = JSON.parse(t.activeModules || "[]"); } catch(e) { modules = []; }
    if (!modules.includes("crm")) {
      modules.push("crm");
      await prisma.tenant.update({
        where: { id: t.id },
        data: { activeModules: JSON.stringify(modules) }
      });
    }
  }

  console.log("İŞLEM TAMAM: 30 Örnek veri oluşturuldu ve tüm şirketlere CRM açıldı.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
