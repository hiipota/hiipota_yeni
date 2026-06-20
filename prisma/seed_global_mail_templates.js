const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Global Leave Mail Templates...");

  // Ensure SYSTEM tenant exists for global records
  let systemTenant = await prisma.tenant.findUnique({ where: { id: "SYSTEM" } });
  if (!systemTenant) {
    systemTenant = await prisma.tenant.create({
      data: {
        id: "SYSTEM",
        slug: "system",
        name: "Sistem Varsayılanları",
        isActive: true,
      }
    });
  }

  const templates = [
    {
      type: "REQUEST_SUBMITTED",
      subject: "Yeni İzin Talebi: {{employee_name}}",
      body: "Sayın {{manager_name}},\n\n{{employee_name}} tarafından {{start_date}} - {{end_date}} tarihleri arasında toplam {{total_days}} iş günü sürecek bir izin talebi oluşturulmuştur.\n\nİzin Türü: {{leave_type}}\n{{additional_notes}}\n\nOnaylamak veya reddetmek için aşağıdaki bağlantıyı kullanabilirsiniz:\n{{approval_link}}\n\nİyi çalışmalar,\n{{company_name}} İnsan Kaynakları",
      isGlobal: true,
      isActive: true,
    },
    {
      type: "EMPLOYEE_REQUEST_CREATED",
      subject: "Adınıza İzin Talebi Oluşturuldu",
      body: "Merhaba {{employee_name}},\n\n{{start_date}} - {{end_date}} tarihleri arasında toplam {{total_days}} iş günü sürecek {{leave_type}} talebiniz oluşturulmuştur.\n\n{{additional_notes}}\n\nOnay sürecini sistem üzerinden takip edebilirsiniz.\n\n{{company_name}} İnsan Kaynakları",
      isGlobal: true,
      isActive: true,
    },
    {
      type: "FINAL_APPROVAL",
      subject: "İzin Talebiniz Onaylandı",
      body: "Merhaba {{employee_name}},\n\n{{start_date}} - {{end_date}} tarihleri arasındaki {{total_days}} günlük izin talebiniz nihai onaydan geçmiştir. İzin formunuzu sistem üzerinden indirebilir veya İK departmanına teslim edebilirsiniz.\n\nKeyifli tatiller dileriz.\n\n{{company_name}} İnsan Kaynakları",
      isGlobal: true,
      isActive: true,
    },
    {
      type: "HR_NOTIFICATION",
      subject: "Yeni İzin Onay Akışı Tamamlandı: {{employee_name}}",
      body: "Sayın İK Yetkilisi,\n\n{{employee_name}} personeline ait izin talebi yöneticisi tarafından onaylanmıştır. Bordro ve evrak işlemleri için sistem üzerinden takip edebilirsiniz.\n\nDetaylar:\nBaşlangıç: {{start_date}}\nBitiş: {{end_date}}\nSüre: {{total_days}} Gün\n\n{{company_name}}",
      isGlobal: true,
      isActive: true,
    },
  ];

  for (const t of templates) {
    await prisma.leaveMailTemplate.upsert({
      where: { tenantId_type: { tenantId: "SYSTEM", type: t.type } },
      update: { ...t },
      create: { ...t, tenantId: "SYSTEM" }
    });
  }

  console.log("Global templates seeded under SYSTEM tenant.");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
