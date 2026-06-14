const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');

let content = fs.readFileSync('C:\\Users\\SAO\\.gemini\\antigravity\\playground\\hidden-event\\scripts\\seed-exams-generator.js', 'utf8');

// We evaluate the script but we OVERRIDE main
eval(content.replace(/async function main\(\) \{[\s\S]*\}[\s\S]*main\(\)[\s\S]*\}\);/, ''));

async function seedAll() {
  const tenants = await prisma.tenant.findMany();
  if (tenants.length === 0) {
    console.error("Lütfen önce veritabanında bir Tenant (şirket) oluşturun.");
    return;
  }

  for (const tenant of tenants) {
    const tenantId = tenant.id;
    console.log(`Hedef Tenant ID: ${tenantId}`);

    const exams = [
      { title: "İngilizce Sınavı", type: "ENGLISH" },
      { title: "Almanca Sınavı", type: "GERMAN" },
      { title: "Genel Kültür Sınavı", type: "GENERAL_KNOWLEDGE" },
      { title: "Genel Yetenek Sınavı", type: "GENERAL_ABILITY" }
    ];

    for (const e of exams) {
      let exam = await prisma.exam.findFirst({
        where: { tenantId, type: e.type }
      });

      if (!exam) {
        exam = await prisma.exam.create({
          data: {
            tenantId,
            title: e.title,
            type: e.type,
            maxDuration: 50,
            maxScore: 100,
            isActive: true
          }
        });
        console.log(`Yeni sınav oluşturuldu: ${e.title}`);
      } else {
        console.log(`Mevcut sınav güncelleniyor: ${e.title}`);
        await prisma.examQuestion.deleteMany({ where: { examId: exam.id } });
      }

      let questionsToAdd = [];
      if (e.type === "ENGLISH") questionsToAdd = getEnglishQuestions();
      else if (e.type === "GERMAN") questionsToAdd = getGermanQuestions();
      else if (e.type === "GENERAL_KNOWLEDGE") questionsToAdd = getGkQuestions();
      else if (e.type === "GENERAL_ABILITY") questionsToAdd = getGyQuestions();

      for (const q of questionsToAdd) {
        await prisma.examQuestion.create({
          data: {
            examId: exam.id,
            questionText: q.questionText,
            paragraphText: q.paragraphText || null,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            optionE: q.optionE,
            correctOption: q.correctOption,
            difficulty: q.difficulty,
            orderNo: q.orderNo
          }
        });
      }
      console.log(`${e.title} için ${questionsToAdd.length} soru başarıyla eklendi.`);
    }
  }

  console.log("Tüm sınavlar ve 200 adet soru başarıyla veritabanına tohumlandı.");
}

seedAll().catch(console.error).finally(() => prisma.$disconnect());
