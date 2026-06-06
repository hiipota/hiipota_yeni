// Seed Script: Evrak Takibi - Gercekci Ornekler (5 sirket x 10 kisi = 50 ornek)
// Calistirma: node scripts/seed_onboarding_tracking.js

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("=== Evrak Takibi Seed Verileri Olusturuluyor ===\n");

  // 1. Tum sirketleri al
  const tenants = await prisma.tenant.findMany({ select: { id: true, name: true } });
  if (tenants.length === 0) {
    console.log("Hic sirket bulunamadi.");
    return;
  }

  // 2. Global sablonlari al veya olustur
  let templates = await prisma.onboardingDocumentTemplate.findMany();
  if (templates.length === 0) {
    console.log("Sablonlar bulunamadi, olusturuluyor...");
    const defaultTemplates = [
      { name: "Kimlik Fotokopisi", description: "TC Kimlik karti veya pasaport fotokopisi", category: "KIMLIK" },
      { name: "SGK Isyeri Bildirimi", description: "SGK ise giris bildirgesi", category: "RESMI" },
      { name: "Diploma / Mezuniyet Belgesi", description: "En son mezun olunan okul diplomasi", category: "EGITIM" },
      { name: "Ikametgah Belgesi", description: "Guncel ikametgah belgesi", category: "ADRES" },
      { name: "Adli Sicil Kaydi", description: "E-Devlet uzerinden alinmis adli sicil kaydi", category: "RESMI" },
      { name: "Saglik Raporu", description: "Ise giris saglik raporu", category: "SAGLIK" },
      { name: "Kan Grubu Belgesi", description: "Kan grubu karti veya raporu", category: "SAGLIK" },
      { name: "Vesikalik Fotograf", description: "Son 6 ay icinde cekilmis 2 adet vesikalik", category: "KIMLIK" },
      { name: "Banka Hesap Bilgileri", description: "Maas hesabi IBAN bilgisi", category: "FINANS" },
      { name: "Askerlik Durum Belgesi", description: "Askerlik tecil veya terhis belgesi (erkek personel)", category: "RESMI" },
    ];
    for (const t of defaultTemplates) {
      await prisma.onboardingDocumentTemplate.create({ data: t });
    }
    templates = await prisma.onboardingDocumentTemplate.findMany();
  }

  // 3. Oncelikle eski seed verilerini temizle
  console.log("Eski evrak verileri temizleniyor...");
  for (const tenant of tenants) {
    const empIds = await prisma.employee.findMany({
      where: { tenantId: tenant.id },
      select: { id: true }
    });
    if (empIds.length > 0) {
      await prisma.employeeOnboardingFile.deleteMany({
        where: { employeeId: { in: empIds.map(e => e.id) } }
      });
    }
  }
  console.log("Temizlik tamamlandi.\n");

  // 4. Her sirket icin 10 kisi sec ve evrak verisi olustur
  // Kaliplar: her sirkette farkli kombinasyonlar
  // Pattern: [tamKisi, tamKisi, ..., eksikKisi, eksikKisi, ...]
  const patterns = [
    // Sirket 1: 4 tam, 6 eksik (cesitli eksiklikler)
    [
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { missing: [0, 2] },        // Kimlik + Diploma eksik
      { missing: [1, 4, 5] },     // SGK + Adli Sicil + Saglik eksik
      { missing: [3, 6, 7] },     // Ikametgah + Kan Grubu + Vesikalik eksik
      { missing: [8] },           // Banka eksik
      { missing: [0, 1, 2, 3] },  // Ilk 4 evrak eksik
      { missing: [5, 6, 7, 8, 9] }, // Son 5 evrak eksik
    ],
    // Sirket 2: 3 tam, 7 eksik
    [
      { complete: true },
      { complete: true },
      { complete: true },
      { missing: [0] },
      { missing: [1, 3] },
      { missing: [2, 5, 8] },
      { missing: [4, 6] },
      { missing: [7, 9] },
      { missing: [0, 3, 5, 7] },
      { missing: [1, 2, 4, 6, 8, 9] },
    ],
    // Sirket 3: 5 tam, 5 eksik
    [
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { missing: [0, 1] },
      { missing: [3, 5] },
      { missing: [2, 7, 9] },
      { missing: [4, 6, 8] },
      { missing: [0, 2, 4, 6, 8] },
    ],
    // Sirket 4: 2 tam, 8 eksik
    [
      { complete: true },
      { complete: true },
      { missing: [0] },
      { missing: [1] },
      { missing: [2, 3] },
      { missing: [4, 5] },
      { missing: [6, 7, 8] },
      { missing: [0, 3, 6, 9] },
      { missing: [1, 4, 7] },
      { missing: [2, 5, 8, 9] },
    ],
    // Sirket 5: 6 tam, 4 eksik
    [
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { complete: true },
      { missing: [0, 5] },
      { missing: [2, 8] },
      { missing: [1, 3, 7] },
      { missing: [4, 6, 9] },
    ],
  ];

  let grandTotal = 0;

  for (let ti = 0; ti < tenants.length; ti++) {
    const tenant = tenants[ti];
    const pattern = patterns[ti % patterns.length];

    console.log(`--- ${tenant.name} ---`);

    // Sablonlari MANDATORY yap
    for (const tpl of templates) {
      await prisma.onboardingDocumentSetting.upsert({
        where: { tenantId_templateId: { tenantId: tenant.id, templateId: tpl.id } },
        update: { status: "MANDATORY" },
        create: { tenantId: tenant.id, templateId: tpl.id, status: "MANDATORY" },
      });
    }

    // 10 personel sec
    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id },
      select: { id: true, firstName: true, lastName: true, department: true, title: true, email: true, hireDate: true },
      take: 10,
    });

    if (employees.length < 10) {
      console.log(`  UYARI: Sadece ${employees.length} personel bulundu.`);
    }

    let created = 0;
    for (let ei = 0; ei < Math.min(employees.length, 10); ei++) {
      const emp = employees[ei];
      const p = pattern[ei];
      const missingIndices = new Set(p.missing || []);
      const isComplete = p.complete === true;

      const statusNotes = [];

      for (let di = 0; di < templates.length; di++) {
        const tpl = templates[di];
        let status, receivedAt, note, fileUrl;

        if (isComplete || !missingIndices.has(di)) {
          // Tamamlanmis evrak
          status = "APPROVED";
          const days = Math.floor(Math.random() * 7) + 1;
          const baseDate = emp.hireDate ? new Date(emp.hireDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
          receivedAt = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
          note = "Evrak teslim alindi ve onaylandi.";
          fileUrl = `/uploads/docs/${emp.id}_${tpl.id}.pdf`;
        } else {
          // %30 SUBMITTED (incelemede), %70 PENDING (eksik)
          if (Math.random() < 0.3) {
            status = "SUBMITTED";
            note = "Evrak yuklendi, inceleme bekliyor.";
            fileUrl = `/uploads/docs/${emp.id}_${tpl.id}_draft.pdf`;
            receivedAt = null;
          } else {
            status = "PENDING";
            note = null;
            fileUrl = null;
            receivedAt = null;
          }
          statusNotes.push(tpl.name);
        }

        await prisma.employeeOnboardingFile.create({
          data: {
            employeeId: emp.id,
            templateId: tpl.id,
            status,
            receivedAt,
            note,
            fileUrl,
          },
        });
        created++;
      }

      const completedCount = templates.length - (p.missing?.length || 0);
      const progress = isComplete ? 100 : Math.round((completedCount / templates.length) * 100);
      const statusLabel = isComplete ? "TAM" : `EKSIK (${statusNotes.join(", ")})`;
      console.log(`  ${(ei+1).toString().padStart(2)}. ${emp.firstName} ${emp.lastName} | ${emp.department || "-"} | %${progress} | ${statusLabel}`);
    }
    grandTotal += created;
    console.log(`  >> ${created} evrak kaydi olusturuldu.\n`);
  }

  console.log(`=== TOPLAM: ${grandTotal} evrak kaydi, ${tenants.length} sirket, ${Math.min(tenants.length * 10, grandTotal / templates.length)} personel ===`);
}

main()
  .catch((e) => { console.error("Seed hatasi:", e); process.exit(1); })
  .finally(() => prisma.$disconnect());