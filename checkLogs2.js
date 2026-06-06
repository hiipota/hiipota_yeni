const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function checkLogs() {
  const logs = await prisma.systemLog.findMany({
    where: { type: "ERROR" },
    orderBy: { createdAt: "desc" },
    take: 1
  });
  if(logs.length > 0) {
    console.log("ERROR MESSAGE:");
    console.log(logs[0].data.error);
    console.log("STACK:");
    console.log(logs[0].data.stack);
  }
}
checkLogs().finally(() => prisma.$disconnect());
