const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  console.log("Seeding signed form missing test data...");

  // Find Teknopark tenant
  const tenant = await prisma.tenant.findFirst({
    where: { slug: "teknopark" }
  });

  if (!tenant) {
    console.error("Teknopark tenant not found!");
    return;
  }

  const tenantId = tenant.id;

  // Find ANNUAL_PAID leave type
  const leaveType = await prisma.leaveType.findFirst({
    where: { tenantId, code: "ANNUAL_PAID" }
  });

  if (!leaveType) {
    console.error("ANNUAL_PAID leave type not found!");
    return;
  }

  // Employees list to check/seed
  const employeeEmails = [
    "melis.yilmaz@teknopark.com",
    "yesim.arslan@teknopark.com",
    "gokhan.yildiz@teknopark.com"
  ];

  const year = new Date().getFullYear();

  for (const email of employeeEmails) {
    const employee = await prisma.employee.findFirst({
      where: { email, tenantId }
    });

    if (!employee) {
      console.log(`Employee not found for email: ${email}`);
      continue;
    }

    console.log(`Updating/Seeding for ${employee.firstName} ${employee.lastName}...`);

    // Ensure they have a leave balance
    const balance = await prisma.leaveBalance.upsert({
      where: {
        tenantId_employeeId_leaveTypeCode_year: {
          tenantId,
          employeeId: employee.id,
          leaveTypeCode: "ANNUAL_PAID",
          year
        }
      },
      update: {
        entitledDays: 20,
        carriedOverDays: 5,
        usedDays: 4,
        pendingDays: 2
      },
      create: {
        tenantId,
        employeeId: employee.id,
        leaveTypeCode: "ANNUAL_PAID",
        year,
        entitledDays: 20,
        carriedOverDays: 5,
        usedDays: 4,
        pendingDays: 2
      }
    });

    // Create a leave request with APPROVED status but isSignedFormReceived = false
    const start = new Date();
    start.setDate(start.getDate() - 5);
    const end = new Date(start);
    end.setDate(end.getDate() + 3);

    await prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: employee.id,
        leaveTypeId: leaveType.id,
        leaveTypeCode: leaveType.code,
        startDate: start,
        endDate: end,
        workingDays: 3,
        status: "APPROVED",
        reason: "Yýllýk Ýzin (Islak Ýmzalý Form Bekleniyor)",
        isSignedFormReceived: false,
        signedFormReceivedAt: null,
        isCancelFormReceived: false
      }
    });

    console.log(`Seeded signed form pending leave for ${employee.firstName}`);
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());

