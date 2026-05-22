
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const evaluationQuestions = [
  { category: 'Teknik Yetkinlikler', question: 'Alanındaki teknik bilgisi ve uygulama becerisi.', description: 'Teknik standartlara uyum ve bilgi derinliği.' },
  { category: 'Teknik Yetkinlikler', question: 'Karmaşık problemleri analiz etme ve çözüm üretme yeteneği.', description: 'Analitik düşünme ve çözüm odaklılık.' },
  { category: 'Sosyal Yetkinlikler', question: 'İş arkadaşlarıyla olan iletişim ve iş birliği düzeyi.', description: 'Takım çalışması ve uyum.' },
  { category: 'Sosyal Yetkinlikler', question: 'Geri bildirimleri açık yüreklilikle karşılama ve gelişim alanlarını sahiplenme.', description: 'Gelişime açıklık.' },
  { category: 'Yöneticilik Yetkinlikleri', question: 'Ekip üyelerini motive etme ve onlara mentorluk yapma.', description: 'Liderlik ve gelişim desteği.' },
  { category: 'Yöneticilik Yetkinlikleri', question: 'Görevleri doğru kişilere delege etme ve süreçleri takip etme.', description: 'Delegasyon ve takip.' },
  { category: 'Kurumsal Değerler', question: 'Şirket kültürüne uyum ve kurumsal değerleri temsil etme.', description: 'Temsil yeteneği.' },
  { category: 'Kurumsal Değerler', question: 'Sorumluluk alma ve iş sahipliği bilinci.', description: 'İş sahipliği.' },
];

const realisticComments = [
  "Teknik konularda oldukça derin bilgili, ancak iletişimde bazen daha net olabilir.",
  "Takım çalışmasına yatkın, yardımlaşmaktan çekinmiyor. Proje teslimlerinde çok titiz.",
  "Liderlik vasıfları gelişmiş, ekibini çok iyi yönlendiriyor. Stratejik bakış açısı kuvvetli.",
  "Gelişime çok açık, aldığı geri bildirimleri hemen aksiyona döküyor. Takdir edilesi bir azmi var.",
  "Zaman yönetimi konusunda biraz daha hassas olması gerektiğini düşünüyorum, ancak iş kalitesi mükemmel.",
  "Çözüm odaklı yaklaşımı sayesinde kriz anlarını çok iyi yönetiyor.",
  "Müşteri odaklılığı çok yüksek, talepleri anlamada ve doğru yönlendirmede başarılı.",
  "Yenilikçi fikirleriyle ekibe vizyon katıyor. Yeni teknolojileri takip etme hızı çok iyi.",
  "Delegasyon konusunda ekibine daha fazla güvenmeli, her detayı kontrol etmeye çalışması yavaşlatabiliyor.",
  "Pozitif enerjisiyle çalışma ortamını güzelleştiriyor, her zaman yapıcı bir tutum sergiliyor."
];

const aiAnalyses = [
  {
    strengths: ["Analitik düşünme ve problem çözme", "Teknik uzmanlık", "Sorumluluk bilinci"],
    weaknesses: ["Zaman yönetimi", "Delegasyon", "Topluluk önünde konuşma"],
    summary: "Teknik yetkinlikleri çok yüksek olan çalışanımızın, liderlik rollerinde daha başarılı olması için yetki devri ve zaman yönetimi konularında desteklenmesi önerilir."
  },
  {
    strengths: ["Etkili iletişim", "Takım çalışması", "Müşteri odaklılık"],
    weaknesses: ["Teknik detaylara odaklanma", "Dökümantasyon hızı", "Karar verme hızı"],
    summary: "Sosyal becerileri ekibe büyük değer katıyor. Teknik derinliğini artıracak eğitimlerle çok daha verimli hale gelecektir."
  }
];

async function main() {
  console.log('🌟 Sonuçlanmış 360 Derece Örnek Veri Enjeksiyonu Başladı...');

  const tenants = await prisma.tenant.findMany({
    include: {
      employees: {
        take: 30,
        include: { user: true }
      }
    }
  });

  // Temizlik
  console.log('Eski değerlendirme verileri temizleniyor...');
  await prisma.evalResponse.deleteMany();
  await prisma.evalDraft.deleteMany();
  await prisma.evalParticipant.deleteMany();
  await prisma.evalResult.deleteMany();
  await prisma.evalCategoryScore.deleteMany();
  await prisma.evalPeriod.deleteMany();
  await prisma.evalTemplate.deleteMany();
  await prisma.evalQuestionTemplate.deleteMany();
  await prisma.evaluationSettings.deleteMany();

  for (const tenant of tenants) {
    console.log(`🏢 Şirket: ${tenant.name} için veriler oluşturuluyor...`);

    // 0. Ayarlar
    await prisma.evaluationSettings.create({
      data: {
        tenantId: tenant.id,
        weightSelf: 10,
        weightManager: 40,
        weightPeer: 30,
        weightSubordinate: 20,
      }
    });

    // 1. Soru Havuzu
    const questionTemplates = [];
    for (const q of evaluationQuestions) {
      const qt = await prisma.evalQuestionTemplate.create({
        data: {
          tenantId: tenant.id,
          category: q.category,
          question: q.question,
          isActive: true
        }
      });
      questionTemplates.push(qt);
    }

    // 2. Şablon
    const template = await prisma.evalTemplate.create({
      data: {
        tenantId: tenant.id,
        name: 'Kurumsal Yetkinlik Değerlendirmesi',
        questions: JSON.stringify(questionTemplates.map(q => q.id)),
      }
    });

    // 3. Dönem
    const period = await prisma.evalPeriod.create({
      data: {
        tenantId: tenant.id,
        templateId: template.id,
        name: '2023 Yıl Sonu Performans Dönemi',
        startDate: new Date('2023-12-01'),
        endDate: new Date('2023-12-31'),
        status: 'COMPLETED'
      }
    });

    // 4. Katılımcılar ve Yanıtlar (20 Örnek/Şirket)
    const employees = tenant.employees;
    const count = Math.min(employees.length, 20);

    for (let i = 0; i < count; i++) {
      const evaluatee = employees[i];
      const questions = questionTemplates;

      // İlişkiler: Self, Manager, 2 Peers
      const manager = employees.find(e => e.id !== evaluatee.id && e.title?.includes('Müdür')) || employees[(i + 1) % employees.length];
      const peers = employees.filter(e => e.id !== evaluatee.id && e.id !== manager.id).slice(0, 2);

      const roles = [
        { id: evaluatee.id, rel: 'SELF' },
        { id: manager.id, rel: 'MANAGER' },
        ...peers.map(p => ({ id: p.id, rel: 'PEER' })),
      ];

      const catScores: Record<string, number[]> = {};

      for (const role of roles) {
        const participant = await prisma.evalParticipant.create({
          data: {
            tenantId: tenant.id,
            periodId: period.id,
            evaluateeId: evaluatee.id,
            evaluatorId: role.id,
            relationship: role.rel,
            status: 'COMPLETED',
            completedAt: new Date()
          }
        });

        for (const qt of questions) {
          const score = 3 + Math.floor(Math.random() * 3); // 3, 4, 5
          await prisma.evalResponse.create({
            data: {
              tenantId: tenant.id,
              participantId: participant.id,
              questionId: qt.id,
              score: score,
              comment: realisticComments[Math.floor(Math.random() * realisticComments.length)]
            }
          });
          if (!catScores[qt.category]) catScores[qt.category] = [];
          catScores[qt.category].push(score);
        }
      }

      // Final Result
      const finalScore = 3.5 + (Math.random() * 1.5);
      const ai = aiAnalyses[i % aiAnalyses.length];

      await prisma.evalResult.create({
        data: {
          tenantId: tenant.id,
          periodId: period.id,
          evaluateeId: evaluatee.id,
          finalScore: parseFloat(finalScore.toFixed(1)),
          strengths: JSON.stringify(ai.strengths),
          weaknesses: JSON.stringify(ai.weaknesses),
          aiSuggestions: JSON.stringify(ai),
          status: 'PUBLISHED'
        }
      });
    }
  }

  console.log('✅ Sonuçlanmış Örnek Veri Enjeksiyonu Tamamlandı!');
}

main().catch(e => { console.error(e); process.exit(1); });
