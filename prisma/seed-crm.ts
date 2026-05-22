import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmp2prmkk0000czmqnb8rjosq';
  const userId = 'cmp2prmp90006czmq2o96nunb';

  console.log('Starting CRM seed...');

  // Default Pipeline Stages
  const stages = [
    { name: 'Yeni Lead', order: 1, color: '#6366f1' },
    { name: 'İlk Temas', order: 2, color: '#3b82f6' },
    { name: 'Toplantı Planlandı', order: 3, color: '#8b5cf6' },
    { name: 'Teklif Hazırlanıyor', order: 4, color: '#f59e0b' },
    { name: 'Teklif Gönderildi', order: 5, color: '#ef4444' },
    { name: 'Pazarlık', order: 6, color: '#f97316' },
    { name: 'Kazanıldı', order: 7, color: '#10b981' },
    { name: 'Kaybedildi', order: 8, color: '#64748b' },
  ];

  for (const stage of stages) {
    const stageId = `stage-${stage.name.toLowerCase().replace(/ /g, '-')}`;
    await (prisma as any).crmPipelineStage.upsert({
      where: { id: stageId },
      update: {},
      create: {
        id: stageId,
        tenantId,
        ...stage,
      },
    });
  }

  // Realistic Leads
  const leads = [
    {
      companyName: 'Teknopark İstanbul',
      industry: 'Teknoloji',
      contactPerson: 'Melis Yılmaz',
      phone: '0532 111 22 33',
      email: 'melis.yilmaz@teknopark.com',
      status: 'PROPOSAL_SENT',
      priority: 'HIGH',
      potentialValue: 150000,
      latitude: 40.91,
      longitude: 29.32,
      assignedToId: userId,
    },
    {
      companyName: 'Global Lojistik A.Ş.',
      industry: 'Lojistik',
      contactPerson: 'Ahmet Ak',
      phone: '0533 444 55 66',
      email: 'ahmet.ak@global.com',
      status: 'CONTACTED',
      priority: 'MEDIUM',
      potentialValue: 85000,
      latitude: 41.05,
      longitude: 28.85,
      assignedToId: userId,
    },
  ];

  for (const lead of leads) {
    const createdLead = await (prisma as any).crmLead.create({
      data: {
        tenantId,
        ...lead,
      },
    });

    await (prisma as any).crmActivity.create({
      data: {
        tenantId,
        leadId: createdLead.id,
        userId,
        type: 'MEETING',
        content: 'İlk tanışma toplantısı gerçekleştirildi.',
      },
    });
  }

  // Mail Templates
  const templates = [
    {
      type: 'FOLLOW_UP',
      subject: 'Takip: [Şirket Adı]',
      body: 'Sayın [İlgili Kişi], Görüşmemizi takip etmek istedim.',
    }
  ];

  for (const t of templates) {
    await (prisma as any).crmMailTemplate.create({
      data: {
        ...t,
        tenantId: null
      }
    }).catch(() => console.log('Template already exists or error.'));
  }

  console.log('CRM seeding completed.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
