const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Tekno Park Şirketi CMA data...');

  // Create or get Tenant
  let tenant = await prisma.tenant.findUnique({
    where: { slug: 'tekno-park' }
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'Tekno Park Şirketi',
        slug: 'tekno-park',
        themeColor: '#0ea5e9',
        activeModules: JSON.stringify(['SURVEY']),
        maxEmployees: 150
      }
    });
    console.log('Created Tenant: Tekno Park Şirketi');
  }

  // Find a Super Admin or create a dummy user for createdById
  let superAdmin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' }
  });
  
  if (!superAdmin) {
     // fallback
     superAdmin = await prisma.user.findFirst();
  }
  
  const creatorId = superAdmin ? superAdmin.id : 'dummy-id';

  // Create Employees for Responses
  const employeesData = [
    { firstName: 'Ahmet', lastName: 'Yılmaz', email: 'ahmet.yilmaz@teknopark.com', tenantId: tenant.id },
    { firstName: 'Ayşe', lastName: 'Kaya', email: 'ayse.kaya@teknopark.com', tenantId: tenant.id },
    { firstName: 'Mehmet', lastName: 'Demir', email: 'mehmet.demir@teknopark.com', tenantId: tenant.id },
    { firstName: 'Elif', lastName: 'Çelik', email: 'elif.celik@teknopark.com', tenantId: tenant.id },
    { firstName: 'Can', lastName: 'Özkan', email: 'can.ozkan@teknopark.com', tenantId: tenant.id }
  ];

  const employees = [];
  for (const emp of employeesData) {
    let e = await prisma.employee.findUnique({ where: { email: emp.email } });
    if (!e) {
      e = await prisma.employee.create({ data: emp });
    }
    employees.push(e);
  }

  // Cleanup old surveys for this tenant
  await prisma.survey.deleteMany({
    where: { tenantId: tenant.id }
  });

  // 1. Completed Survey
  const completedSurvey = await prisma.survey.create({
    data: {
      tenantId: tenant.id,
      title: '2026 İlk Çeyrek Kurumsal Memnuniyet ve Vizyon Analizi',
      description: 'Şirketimizin 2026 yılı 1. çeyreğindeki performansını, liderlik iletişimini ve kurum kültürünü değerlendirdiğimiz dönemsel ÇMA anketi.',
      status: 'CLOSED',
      isAnonymous: false,
      startDate: new Date(new Date().setMonth(new Date().getMonth() - 2)),
      endDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
      createdById: creatorId,
      questions: {
        create: [
          { text: 'Yöneticilerinizin size karşı tutumu nasıldır?', type: 'RATING', isRequired: true, order: 1 },
          { text: 'Kurumun teknolojik altyapısı işinizi yapmanız için yeterli mi?', type: 'YES_NO', isRequired: true, order: 2 },
          { text: 'Stratejik hedeflere ne kadar hakimsiniz?', type: 'RATING', isRequired: true, order: 3 },
          { text: 'Şirket içi iletişimden ne kadar memnunsunuz?', type: 'RATING', isRequired: true, order: 4 },
        ]
      }
    },
    include: { questions: true }
  });

  // Create responses for completed survey
  for (const emp of employees) {
    await prisma.surveyResponse.create({
      data: {
        surveyId: completedSurvey.id,
        employeeId: emp.id,
        submittedAt: new Date(new Date().setMonth(new Date().getMonth() - 1, 15)),
        answers: {
          create: [
            { questionId: completedSurvey.questions[0].id, value: String(Math.floor(Math.random() * 2) + 4) }, // 4 or 5
            { questionId: completedSurvey.questions[1].id, value: 'Evet' },
            { questionId: completedSurvey.questions[2].id, value: String(Math.floor(Math.random() * 3) + 3) }, // 3, 4, 5
            { questionId: completedSurvey.questions[3].id, value: String(Math.floor(Math.random() * 2) + 4) }
          ]
        }
      }
    });
  }

  // 2. Active Survey
  const activeSurvey = await prisma.survey.create({
    data: {
      tenantId: tenant.id,
      title: 'Uzaktan Çalışma Verimliliği ve Beklentiler',
      description: 'Yeni nesil çalışma modelimizde ekip içi iletişimi ve kişisel verimliliği ölçmeyi hedefleyen aktif değerlendirme.',
      status: 'ACTIVE',
      isAnonymous: true,
      startDate: new Date(new Date().setDate(new Date().getDate() - 5)),
      createdById: creatorId,
      questions: {
        create: [
          { text: 'Haftada kaç gün ofise gelmeyi tercih edersiniz?', type: 'SINGLE_CHOICE', options: JSON.stringify(['1 Gün', '2 Gün', '3 Gün', 'Tamamen Ofis', 'Tamamen Uzaktan']), isRequired: true, order: 1 },
          { text: 'Uzaktan çalışırken odaklanma sorunu yaşıyor musunuz?', type: 'YES_NO', isRequired: true, order: 2 },
          { text: 'İş-yaşam dengeniz ne durumda?', type: 'RATING', isRequired: true, order: 3 },
        ]
      }
    },
    include: { questions: true }
  });

  // Create partial responses for active survey (3 out of 5 people answered)
  for (let i = 0; i < 3; i++) {
    await prisma.surveyResponse.create({
      data: {
        surveyId: activeSurvey.id,
        employeeId: employees[i].id,
        submittedAt: new Date(),
        answers: {
          create: [
            { questionId: activeSurvey.questions[0].id, value: '2 Gün' },
            { questionId: activeSurvey.questions[1].id, value: 'Hayır' },
            { questionId: activeSurvey.questions[2].id, value: '4' },
          ]
        }
      }
    });
  }

  // 3. Draft Survey
  await prisma.survey.create({
    data: {
      tenantId: tenant.id,
      title: 'Yıl Sonu Hedefleri ve Aidiyet Analizi',
      description: 'Yıl sonunda uygulanmak üzere hazırlanan, çalışan aidiyeti ve kariyer hedeflerini ölçen stratejik anket.',
      status: 'DRAFT',
      isAnonymous: false,
      createdById: creatorId,
      questions: {
        create: [
          { text: 'Kendinizi 5 yıl sonra bu şirkette görüyor musunuz?', type: 'YES_NO', isRequired: true, order: 1 },
          { text: 'Şirketin hedefleriyle kişisel hedefleriniz ne ölçüde örtüşüyor?', type: 'RATING', isRequired: true, order: 2 }
        ]
      }
    }
  });

  console.log('Successfully seeded CMA data for Tekno Park Şirketi!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
