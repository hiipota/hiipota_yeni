import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Massive CMA Seed Başlıyor...");

  // 1. Clear old CMA Data
  await prisma.surveyAnswer.deleteMany();
  await prisma.surveyResponse.deleteMany();
  await prisma.surveyQuestion.deleteMany();
  await prisma.surveyMailTemplate.deleteMany();
  await prisma.survey.deleteMany();
  
  await prisma.cmaCevap.deleteMany();
  await prisma.cmaYanitDurum.deleteMany();
  await prisma.cmaSoru.deleteMany();
  await prisma.cmaKonu.deleteMany();
  await prisma.cmaAnket.deleteMany();

  console.log("🧹 Eski anket verileri temizlendi.");

  // 2. Ensure Tenants & Employees Exist
  let teknoPark = await prisma.tenant.findUnique({ where: { slug: 'tekno-park' } });
  if (!teknoPark) {
    teknoPark = await prisma.tenant.create({
      data: { slug: 'tekno-park', name: 'Tekno Park Bilişim', themeColor: '#0ea5e9' }
    });
  }

  // Melis Yılmaz and others
  const employees = [
    { firstName: "Melis", lastName: "Yılmaz", email: "melis.yilmaz@teknopark.com", department: "Yazılım", title: "Kıdemli Yazılım Geliştirici" },
    { firstName: "Ahmet", lastName: "Kaya", email: "ahmet.kaya@teknopark.com", department: "İK", title: "İK Müdürü" },
    { firstName: "Can", lastName: "Demir", email: "can.demir@teknopark.com", department: "Yazılım", title: "Ön Yüz Takım Lideri" },
    { firstName: "Ayşe", lastName: "Ak", email: "ayse.ak@teknopark.com", department: "Pazarlama", title: "Pazarlama Uzmanı" },
    { firstName: "Murat", lastName: "Güneş", email: "murat.gunes@teknopark.com", department: "Destek", title: "Destek Uzmanı" },
  ];

  const dbEmployees = [];
  for (const e of employees) {
    const emp = await prisma.employee.upsert({
      where: { email: e.email },
      update: e,
      create: { ...e, tenantId: teknoPark.id }
    });
    dbEmployees.push(emp);
  }

  // 3. Create Mail Templates
  await prisma.surveyMailTemplate.createMany({
    data: [
      {
        tenantId: null,
        type: "INVITATION",
        subject: "Yeni Çalışan Memnuniyeti Anketi: {survey_title}",
        body: "Sayın {employee_name},\n\nŞirketimizdeki çalışma ortamını iyileştirmek için görüşlerinize ihtiyaç duyuyoruz. Lütfen aşağıdaki bağlantıyı kullanarak ankete katılın.\n\nBağlantı: {survey_link}\n\nKatılımınız için teşekkürler."
      },
      {
        tenantId: null,
        type: "REMINDER",
        subject: "Hatırlatma: {survey_title} Anketi",
        body: "Sayın {employee_name},\n\nDevam eden anketimize henüz katılım sağlamadığınızı fark ettik. Görüşleriniz bizim için çok değerli.\n\nLütfen en kısa sürede anketi tamamlayın: {survey_link}"
      }
    ]
  });

  // 4. Create Surveys with Benchmarking
  const lastYearSurvey = await prisma.survey.create({
    data: {
      tenantId: teknoPark.id,
      title: "2025 Genel Memnuniyet Anketi",
      description: "Geçen yılın verileri.",
      status: "CLOSED",
      isAnonymous: false,
      createdById: "system",
      createdAt: new Date(new Date().getFullYear() - 1, 0, 1),
    }
  });

  const currentSurvey = await prisma.survey.create({
    data: {
      tenantId: teknoPark.id,
      title: "2026 Q1 Çalışan Bağlılığı Anketi",
      description: "Bu dönemin en önemli analizi.",
      status: "ACTIVE",
      isAnonymous: false,
      previousSurveyId: lastYearSurvey.id,
      createdById: "system",
    }
  });

  // 5. Create Questions
  const questions = [
    { text: "Şirket kültüründen memnun musunuz?", type: "RATING" },
    { text: "Yöneticinizle olan iletişiminiz nasıl?", type: "RATING" },
    { text: "Çalışma araçlarınız yeterli mi?", type: "SINGLE_CHOICE", options: ["Evet", "Hayır", "Kısmen"] },
    { text: "Eklemek istediğiniz yorumlar?", type: "TEXT" }
  ];

  for (const [idx, q] of questions.entries()) {
    await prisma.surveyQuestion.create({
      data: {
        surveyId: currentSurvey.id,
        text: q.text,
        type: q.type,
        options: q.options ? JSON.stringify(q.options) : "[]",
        order: idx
      }
    });
    // Also for last year
    await prisma.surveyQuestion.create({
      data: {
        surveyId: lastYearSurvey.id,
        text: q.text,
        type: q.type,
        options: q.options ? JSON.stringify(q.options) : "[]",
        order: idx
      }
    });
  }

  // 6. Generate Realistic Responses (Department-based)
  const allQuestions = await prisma.surveyQuestion.findMany({ where: { surveyId: currentSurvey.id } });
  const oldQuestions = await prisma.surveyQuestion.findMany({ where: { surveyId: lastYearSurvey.id } });

  const generateResponses = async (sId: string, qs: any[], date: Date, scoreBias: number) => {
    for (const emp of dbEmployees) {
      const resp = await prisma.surveyResponse.create({
        data: {
          surveyId: sId,
          employeeId: emp.id,
          submittedAt: date
        }
      });

      for (const q of qs) {
        let val = "";
        if (q.type === "RATING") {
          // Department bias
          const bias = emp.department === "Yazılım" ? 1 : 0;
          val = String(Math.min(5, Math.max(1, Math.floor(Math.random() * 3) + scoreBias + bias)));
        } else if (q.type === "SINGLE_CHOICE") {
          val = "Evet";
        } else {
          val = emp.department === "Yazılım" ? "Kodlama ortamı harika!" : "Daha fazla meyve günü istiyoruz.";
        }

        await prisma.surveyAnswer.create({
          data: {
            responseId: resp.id,
            questionId: q.id,
            value: val
          }
        });
      }
    }
  };

  await generateResponses(currentSurvey.id, allQuestions, new Date(), 3);
  await generateResponses(lastYearSurvey.id, oldQuestions, new Date(new Date().getFullYear() - 1, 1, 1), 2);

  console.log("✅ Melis Yılmaz ve Teknopark verileri ile seed tamamlandı!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
