const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function check() {
  const employeeCount = await prisma.employee.count();
  const assetCount = await prisma.asset.count();
  const melis = await prisma.employee.findUnique({ where: { email: "melis.yilmaz@teknopark.com" } });
  const assets = await prisma.asset.findMany({ include: { employee: true } });

  console.log("Employees:", employeeCount);
  console.log("Assets:", assetCount);
  console.log("Melis Yılmaz exists:", !!melis);
  console.log("Asset assignment check:", assets.filter(a => a.employeeId).length, "assigned");
  
  if (melis) {
    const melisAssets = assets.filter(a => a.employeeId === melis.id);
    console.log("Melis's assets:", melisAssets.map(a => a.name));
  }
}

check().catch(console.error).finally(() => prisma.$disconnect());
