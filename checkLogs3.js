const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function checkLogs() {
  const logs = await prisma.systemLog.findMany({
    where: { type: "ERROR" },
    orderBy: { createdAt: "desc" },
    take: 1
  });
  if(logs.length > 0) {
    console.log(JSON.stringify(logs[0].data, null, 2));
  }
}
checkLogs().finally(() => prisma.$disconnect());
