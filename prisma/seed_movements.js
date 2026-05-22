import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: "teknopark" }
  }) || await prisma.tenant.findFirst();

  if (!tenant) {
    console.error("No tenant found");
    return;
  }

  console.log(`Using tenant: ${tenant.name} (${tenant.id})`);

  const melis = await prisma.employee.upsert({
    where: { email: "melis.yilmaz@teknopark.com" },
    update: {},
    create: {
      tenantId: tenant.id,
      firstName: "Melis",
      lastName: "Yılmaz",
      email: "melis.yilmaz@teknopark.com",
      phone: "+90 532 111 22 33",
      department: "Yazılım",
      title: "Kıdemli Yazılım Geliştirici",
      employmentStatus: "ACTIVE",
      hireDate: new Date("2024-01-15"),
      seniorityDate: new Date("2024-01-15"),
      systemCode: 1001,
      salary: 85000,
      salaryType: "NET",
    },
  });

  console.log(`Created/Updated Melis Yılmaz: ${melis.id}`);

  // Create some history for Melis
  const history = [
    {
      employeeId: melis.id,
      changeType: "HIRE",
      newValue: "İşe Giriş: Kıdemli Yazılım Geliştirici",
      effectiveDate: new Date("2024-01-15"),
      notes: "Teknopark bünyesinde göreve başladı.",
    },
    {
      employeeId: melis.id,
      changeType: "POSITION",
      oldValue: "Kıdemli Yazılım Geliştirici",
      newValue: "Yazılım Takım Lideri",
      effectiveDate: new Date("2025-01-01"),
      notes: "Başarılı performans sebebiyle terfi etti.",
    },
    {
      employeeId: melis.id,
      changeType: "SALARY",
      oldValue: "85000",
      newValue: "110000",
      effectiveDate: new Date("2025-01-01"),
      notes: "Yıllık performans artışı ve terfi zammı.",
    },
    {
      employeeId: melis.id,
      changeType: "DEPARTMENT",
      oldValue: "Yazılım",
      newValue: "AR-GE",
      effectiveDate: new Date("2025-03-15"),
      notes: "AR-GE merkezine yatay geçiş.",
    }
  ];

  for (const h of history) {
    await prisma.employeeJobHistory.create({
      data: h
    });
  }

  console.log("Added history for Melis Yılmaz");

  // Add more employees for realism
  const otherEmployees = [
    {
      firstName: "Can",
      lastName: "Demir",
      email: "can.demir@teknopark.com",
      department: "Pazarlama",
      title: "Pazarlama Uzmanı",
      hireDate: new Date("2023-05-10"),
      systemCode: 1002,
    },
    {
      firstName: "Selin",
      lastName: "Aras",
      email: "selin.aras@teknopark.com",
      department: "IK",
      title: "IK Müdürü",
      hireDate: new Date("2022-11-20"),
      systemCode: 1003,
    }
  ];

  for (const emp of otherEmployees) {
    await prisma.employee.upsert({
      where: { email: emp.email },
      update: {},
      create: {
        ...emp,
        tenantId: tenant.id,
        employmentStatus: "ACTIVE",
      }
    });
  }

  console.log("Added more employees.");

  // Seed Corporate Email Templates
  const templates = [
    {
      type: "ONBOARDING_ACTION",
      subject: "Yeni Ekip Üyesi Hoş Geldiniz: {{employee_name}}",
      body: `
<div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background: #ffffff; border-radius: 24px; border: 1px solid #f1f5f9; box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1);">
  <div style="margin-bottom: 32px;">
    <h2 style="color: #0f172a; font-size: 24px; font-weight: 800; margin: 0; letter-spacing: -0.025em;">Aramıza Hoş Geldiniz! 🚀</h2>
    <p style="color: #64748b; font-size: 14px; margin-top: 8px;">Yeni bir başlangıç, yeni bir enerji.</p>
  </div>
  
  <p style="color: #334155; font-size: 16px; line-height: 1.6;">Sayın <strong>{{recipient_name}}</strong>,</p>
  <p style="color: #334155; font-size: 16px; line-height: 1.6;">Ekibimizin yeni üyesi <strong>{{employee_name}}</strong> için işe giriş süreci (onboarding) başlatılmıştır. Bu kapsamda sizinle ilgili bir işlem adımı bulunmaktadır:</p>
  
  <div style="background: #f8fafc; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0; margin: 32px 0;">
    <p style="margin: 0; font-weight: 700; color: #1e293b; font-size: 18px;">{{step_name}}</p>
    <p style="margin: 12px 0 0 0; color: #475569; font-size: 14px; line-height: 1.5;">{{step_instruction}}</p>
  </div>

  <div style="text-align: center; margin: 40px 0;">
    <a href="{{action_url}}" style="background: #4f46e5; color: #ffffff; padding: 16px 32px; border-radius: 12px; text-decoration: none; font-weight: 700; font-size: 14px; display: inline-block; transition: all 0.2s; box-shadow: 0 10px 15px -3px rgba(79, 70, 229, 0.3);">İşlemi Hemen Görüntüle</a>
  </div>

  <div style="border-top: 1px solid #f1f5f9; padding-top: 32px; margin-top: 40px;">
    <p style="font-size: 12px; color: #94a3b8; margin: 0; text-align: center;">
      Bu bildirim <strong>Hiipota Kariyer & Hareket Modülü</strong> tarafından iletilmiştir.<br>
      © 2026 Kurumsal Yönetim Sistemi
    </p>
  </div>
</div>`.trim()
    },
    {
      type: "PROMOTION_NOTIFICATION",
      subject: "Tebrikler: Ünvan ve Görev Değişikliği Bildirimi",
      body: `
<div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; background: #ffffff; border-radius: 24px; border: 1px solid #f1f5f9; box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1);">
  <div style="margin-bottom: 32px; text-align: center;">
    <span style="font-size: 48px;">🌟</span>
    <h2 style="color: #0f172a; font-size: 24px; font-weight: 800; margin: 16px 0 0 0; letter-spacing: -0.025em;">Başarılarınızla Gurur Duyuyoruz!</h2>
  </div>
  
  <p style="color: #334155; font-size: 16px; line-height: 1.6;">Sayın <strong>{{employee_name}}</strong>,</p>
  <p style="color: #334155; font-size: 16px; line-height: 1.6;">Şirketimize kattığınız değer ve gösterdiğiniz üstün performans sonucunda, yeni dönem itibariyle görev tanımınız güncellenmiştir.</p>
  
  <div style="background: #eff6ff; padding: 24px; border-radius: 16px; border: 1px solid #dbeafe; margin: 32px 0;">
    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
      <span style="color: #64748b; font-size: 12px; font-weight: 700; text-transform: uppercase;">Yeni Ünvan</span>
      <span style="color: #1e40af; font-size: 14px; font-weight: 700;">{{new_title}}</span>
    </div>
    <div style="display: flex; justify-content: space-between;">
      <span style="color: #64748b; font-size: 12px; font-weight: 700; text-transform: uppercase;">Geçerlilik Tarihi</span>
      <span style="color: #1e40af; font-size: 14px; font-weight: 700;">{{effective_date}}</span>
    </div>
  </div>

  <p style="color: #334155; font-size: 14px; font-style: italic;">"Liyakat ve başarı odaklı kariyer yolculuğunuzda yanınızda olmaktan mutluluk duyuyoruz."</p>

  <div style="border-top: 1px solid #f1f5f9; padding-top: 32px; margin-top: 40px; text-align: center;">
    <p style="font-size: 12px; color: #94a3b8; margin: 0;">
      Bu bir sistem bilgilendirme mesajıdır.<br>
      <strong>Hiipota Kariyer Gelişim Merkezi</strong>
    </p>
  </div>
</div>`.trim()
    }
  ];

  for (const t of templates) {
    await prisma.workflowEmailTemplate.upsert({
      where: { tenantId_type: { tenantId: tenant.id, type: t.type } },
      update: t,
      create: { ...t, tenantId: tenant.id }
    });
  }

  console.log("Added email templates.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
