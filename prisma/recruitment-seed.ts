const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany();
  if (tenants.length === 0) return;

  for (const tenant of tenants) {
    // Create Job Postings
    const job1 = await prisma.jobPosting.create({
      data: {
        tenantId: tenant.id,
        title: "Senior Fullstack Developer",
        department: "Teknoloji",
        location: "İstanbul (Remote)",
        description: "React ve Node.js konusunda deneyimli çalışma arkadaşları arıyoruz.",
        type: "FULL_TIME",
        status: "PUBLISHED"
      }
    });

    const job2 = await prisma.jobPosting.create({
      data: {
        tenantId: tenant.id,
        title: "İK İş Ortağı (HRBP)",
        department: "İnsan Kaynakları",
        location: "Ankara",
        description: "Şirket kültürünü ileri taşıyacak İK profesyonelleri arıyoruz.",
        type: "FULL_TIME",
        status: "PUBLISHED"
      }
    });

    // Create Candidates
    await prisma.candidate.createMany({
      data: [
        {
          tenantId: tenant.id,
          jobPostingId: job1.id,
          firstName: "Kerem",
          lastName: "Aydın",
          email: "kerem@example.com",
          status: "NEW",
          score: 82
        },
        {
          tenantId: tenant.id,
          jobPostingId: job1.id,
          firstName: "Selin",
          lastName: "Yılmaz",
          email: "selin@example.com",
          status: "SCREENING",
          score: 91
        },
        {
          tenantId: tenant.id,
          jobPostingId: job2.id,
          firstName: "Murat",
          lastName: "Kaya",
          email: "murat.kaya@example.com",
          status: "INTERVIEW",
          score: 75
        },
        {
          tenantId: tenant.id,
          jobPostingId: job1.id,
          firstName: "Aslı",
          lastName: "Demir",
          email: "asli@example.com",
          status: "OFFER",
          score: 95
        }
      ]
    });
  }
  console.log("Recruitment seed data created!");
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
