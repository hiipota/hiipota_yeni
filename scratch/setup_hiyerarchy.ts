import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "TeknoPark" } }
  });

  if (!tenant) {
    console.error("Tenant not found");
    return;
  }

  const employees = await prisma.employee.findMany({
    where: { tenantId: tenant.id }
  });

  const ahmet = employees.find(e => e.lastName === "Yönetici");
  const selin = employees.find(e => e.lastName === "İK");
  const murat = employees.find(e => e.lastName === "Teknik");

  if (!ahmet || !selin || !murat) {
    console.error("Managers not found. Run enrichment first.");
    return;
  }

  console.log(`Setting up hiyerarchy for ${employees.length} employees...`);

  for (const emp of employees) {
    let firstManagerId = ahmet.id;
    let reportingManagerId = ahmet.id;
    let leaveApprover1Id = selin.id;
    let leaveApprover2Id = ahmet.id;

    if (emp.department === "Yazılım" || emp.department === "Teknik") {
      firstManagerId = murat.id;
    } else if (emp.department === "İK" || emp.department === "İnsan Kaynakları") {
      firstManagerId = selin.id;
    }

    // Managers don't report to themselves
    if (emp.id === ahmet.id) {
      firstManagerId = null as any;
      reportingManagerId = null as any;
      leaveApprover1Id = selin.id;
      leaveApprover2Id = null as any;
    } else if (emp.id === murat.id || emp.id === selin.id) {
      firstManagerId = ahmet.id;
      reportingManagerId = ahmet.id;
    }

    await prisma.employee.update({
      where: { id: emp.id },
      data: {
        firstManagerId,
        reportingManagerId,
        leaveApprover1Id,
        leaveApprover2Id
      }
    });
  }

  console.log("Hiyerarchy setup complete.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
