const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function checkLogs() {
  const logs = await prisma.systemLog.findMany({
    where: { type: "ERROR" },
    orderBy: { createdAt: "desc" },
    take: 5
  });
  console.log(JSON.stringify(logs, null, 2));
}
checkLogs().finally(() => prisma.$disconnect());
