const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // 1. Admin kullanıcısını bul ve onun GERÇEK tenantId'sini al
  const admin = await prisma.user.findUnique({
    where: { email: "admin@teknopark.com" }
  });

  if (!admin) {
    console.error("HATA: admin@teknopark.com bulunamadı!");
    return;
  }

  const realTenantId = admin.tenantId;
  console.log(`Admin'in gerçek Şirket ID'si: ${realTenantId}`);

  // 2. Bu şirkete ait eski (varsa) verileri temizle
  const deleted = await prisma.crmLead.deleteMany({
    where: { tenantId: realTenantId }
  });
  console.log(`${deleted.count} adet eski veri temizlendi.`);

  // 3. 30 Tane Yeni Premium Örnek Data Oluştur (Tam doğru ID ile)
  const industries = ["Yazılım", "Savunma", "Enerji", "Biyoteknoloji", "Robotik"];
  const statuses = ["NEW", "CONTACTED", "PROPOSAL_SENT", "WON", "NEGOTIATION"];

  console.log("30 adet kesin örnek veri oluşturuluyor...");
  for (let i = 1; i <= 30; i++) {
    await prisma.crmLead.create({
      data: {
        tenantId: realTenantId,
        companyName: `Teknoloji Devrim ${i} A.Ş.`,
        contactPerson: `Girişimci ${i}`,
        industry: industries[i % industries.length],
        status: statuses[i % statuses.length],
        source: "LinkedIn",
        potentialValue: Math.floor(Math.random() * 500000) + 20000,
        assignedToId: admin.id,
        phone: `0212 900 ${1000 + i}`,
        email: `ceo@devrim${i}.com`,
        address: "İstanbul Teknopark, No: 34",
        isDeleted: false,
        priority: i % 5 === 0 ? "CRITICAL" : "NORMAL"
      }
    });
  }

  // 4. Ayrıca bu şirket için CRM modülünü aktifleştir (Garantiye alalım)
  const tenant = await prisma.tenant.findUnique({ where: { id: realTenantId } });
  if (tenant) {
    let modules = [];
    try { modules = JSON.parse(tenant.activeModules || "[]"); } catch(e) {}
    if (!modules.includes("crm")) {
      modules.push("crm");
      await prisma.tenant.update({
        where: { id: realTenantId },
        data: { activeModules: JSON.stringify(modules) }
      });
    }
  }

  console.log("İŞLEM BAŞARIYLA TAMAMLANDI. Lütfen sayfayı yenileyin.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
