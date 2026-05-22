const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log("No tenant found to seed data.");
    return;
  }

  console.log(`Seeding data for tenant: ${tenant.name}`);

  // 1. Personnel Mail Templates
  const templates = [
    {
      type: "WELCOME",
      subject: "Hoş Geldiniz! - [Şirket Adı] Ailesine Katıldınız",
      body: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #334155; line-height: 1.6;">
          <h2 style="color: #4f46e5;">Yeni Yolculuğunuz Başlıyor!</h2>
          <p>Sayın <strong>{{employeeName}}</strong>,</p>
          <p><strong>{{companyName}}</strong> ailesine hoş geldiniz! Sizin gibi yetenekli bir profesyonelin ekibimize katılmış olmasından dolayı büyük mutluluk duyuyoruz.</p>
          <p>İşe giriş sürecinizin sorunsuz geçmesi için İK ekibimiz sizinle iletişimde kalacaktır. İlk gününüzde ihtiyacınız olacak tüm ekipman ve erişimler masanızda hazır olacaktır.</p>
          <div style="background-color: #f8fafc; padding: 20px; border-radius: 12px; border-left: 4px solid #4f46e5; margin: 20px 0;">
            <p style="margin: 0;"><strong>İlk Gün Bilgileri:</strong></p>
            <ul style="margin: 10px 0 0 0;">
              <li>Başlangıç Tarihi: {{hireDate}}</li>
              <li>Departman: {{department}}</li>
              <li>Yöneticiniz: {{managerName}}</li>
            </ul>
          </div>
          <p>Başarı dolu bir kariyer dileriz.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;">
          <p style="font-size: 12px; color: #94a3b8;">Bu e-posta Hiipota İK Sistemi tarafından otomatik olarak gönderilmiştir.</p>
        </div>
      `
    },
    {
      type: "OFFBOARDING_INFO",
      subject: "Ayrılık Süreci Bilgilendirmesi - [Şirket Adı]",
      body: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #334155; line-height: 1.6;">
          <h2 style="color: #e11d48;">Süreç Bilgilendirmesi</h2>
          <p>Sayın <strong>{{employeeName}}</strong>,</p>
          <p><strong>{{terminationDate}}</strong> tarihi itibarıyla şirketimizden ayrılış süreciniz resmen başlatılmıştır. Birlikte çalıştığımız süre boyunca ekibimize kattığınız değerler için teşekkür ederiz.</p>
          <p>Ayrılış sürecinizin tamamlanabilmesi için aşağıdaki adımların izlenmesi gerekmektedir:</p>
          <ul style="color: #475569;">
            <li>Zimmetli ekipmanların (Bilgisayar, telefon, kart vb.) BT/İdari İşler birimine teslimi.</li>
            <li>Çıkış mülakatının İK yöneticisi ile tamamlanması.</li>
            <li>Sistem erişimlerinin kapatılması.</li>
          </ul>
          <p>Gelecek kariyer yolculuğunuzda başarılar dileriz.</p>
          <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 30px 0;">
          <p style="font-size: 12px; color: #94a3b8;">Saygılarımızla,<br><strong>{{companyName}} İnsan Kaynakları</strong></p>
        </div>
      `
    },
    {
      type: "BIRTHDAY",
      subject: "İyi ki Doğdun! 🎂 - [Şirket Adı]",
      body: `
        <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #334155; line-height: 1.6; text-align: center;">
          <div style="font-size: 48px;">🎉</div>
          <h2 style="color: #db2777;">Mutlu Yıllar, {{employeeFirstName}}!</h2>
          <p>Bugün senin günün! <strong>{{companyName}}</strong> ailesi olarak yeni yaşının sana sağlık, mutluluk ve başarı getirmesini dileriz.</p>
          <p>Ekibimize kattığın enerji ve değer için teşekkür ederiz. İyi ki bizimlesin!</p>
          <div style="margin-top: 30px; font-style: italic; color: #64748b;">
            "Gelecek, bugünden hazırlananlara aittir."
          </div>
        </div>
      `
    }
  ];

  for (const t of templates) {
    await prisma.personnelMailTemplate.upsert({
      where: { tenantId_type: { tenantId: tenant.id, type: t.type } },
      update: t,
      create: { ...t, tenantId: tenant.id }
    });
  }

  // 2. Custom Field Definitions
  const fields = [
    { name: "Ayakkabı Numarası", type: "NUMBER", isRequired: false },
    { name: "Kan Grubu", type: "TEXT", isRequired: false },
    { name: "Acil Durum Yakını", type: "TEXT", isRequired: true },
    { name: "Ehliyet Sınıfı", type: "TEXT", isRequired: false },
    { name: "Tişört Bedeni", type: "TEXT", isRequired: false }
  ];

  for (const f of fields) {
    const exists = await prisma.customFieldDefinition.findFirst({
      where: { tenantId: tenant.id, name: f.name }
    });
    if (!exists) {
      await prisma.customFieldDefinition.create({
        data: { ...f, tenantId: tenant.id }
      });
    }
  }

  // 3. Realistic Sample Employees
  const employees = [
    {
      firstName: "Melis",
      lastName: "Yılmaz",
      email: "melis.yilmaz@example.com",
      phone: "5551234567",
      department: "İnsan Kaynakları",
      title: "İK Müdürü",
      systemCode: 999001,
      hireDate: new Date("2022-01-15"),
      employmentStatus: "ACTIVE",
      gender: "FEMALE",
      bloodType: "A Rh+",
      educationLevel: "Yüksek Lisans"
    },
    {
      firstName: "Can",
      lastName: "Demir",
      email: "can.demir@example.com",
      phone: "5559876543",
      department: "Yazılım",
      title: "Kıdemli Yazılım Mühendisi",
      systemCode: 999002,
      hireDate: new Date("2023-03-10"),
      employmentStatus: "ACTIVE",
      gender: "MALE",
      bloodType: "B Rh+",
      educationLevel: "Lisans"
    }
  ];

  for (const e of employees) {
    await prisma.employee.upsert({
      where: { email: e.email },
      update: e,
      create: { ...e, tenantId: tenant.id }
    });
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
