const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.examQuestion.count();
  console.log(`Total questions in db: ${count}`);
  
  const exams = await prisma.exam.findMany({
    include: {
      _count: { select: { questions: true } }
    }
  });
  console.log('Exams in db:', JSON.stringify(exams, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect();
  });
