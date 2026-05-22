const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function checkMelis() {
  const melis = await prisma.employee.findFirst({
    where: { firstName: "Melis", lastName: "Ünal" },
    include: {
      leaveApprover1: true,
      leaveApprover2: true
    }
  });

  if (melis) {
    console.log("MELIS_FOUND:" + JSON.stringify(melis));
    
    // Ensure approvers are set to the ones I just set up if they are empty
    if (!melis.leaveApprover1Id || !melis.leaveApprover2Id) {
       const hakan = await prisma.employee.findFirst({ where: { email: "emp10_teknopark@hiipota.com" } });
       const zeynep = await prisma.employee.findFirst({ where: { email: "emp9_teknopark@hiipota.com" } });
       
       if (hakan && zeynep) {
          await prisma.employee.update({
            where: { id: melis.id },
            data: {
              leaveApprover1Id: hakan.id,
              leaveApprover2Id: zeynep.id
            }
          });
          console.log("Approvers updated for Melis.");
       }
    }
  } else {
    console.log("Melis not found.");
  }
}

checkMelis()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
