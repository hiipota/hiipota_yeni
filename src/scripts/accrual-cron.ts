import { PrismaClient } from "@prisma/client";
import { differenceInYears, addYears } from "date-fns";

const prisma = new PrismaClient();

async function runAccrual() {
  console.log("Hakediş kontrolü başlıyor...");
  try {
    const employees = await prisma.employee.findMany({
      where: {
        employmentStatus: "ACTIVE"
      },
      include: {
        leaveBalances: true,
        tenant: true
      }
    });

    const now = new Date();

    for (const emp of employees) {
      if (!emp.hireDate) continue;

      const yearsOfService = differenceInYears(now, emp.hireDate);
      if (yearsOfService > 0) {
        const nextAnniversary = addYears(emp.hireDate, yearsOfService);
        const daysSinceAnniversary = differenceInYears(now, nextAnniversary);

        let daysToAdd = 14;
        if (yearsOfService > 5 && yearsOfService <= 15) daysToAdd = 20;
        if (yearsOfService > 15) daysToAdd = 26;

        const existingBalance = emp.leaveBalances.find(b => b.leaveTypeCode === "ANNUAL_PAID" && b.year === now.getFullYear());

        if (!existingBalance) {
          await prisma.leaveBalance.create({
            data: {
              tenantId: emp.tenantId,
              employeeId: emp.id,
              leaveTypeCode: "ANNUAL_PAID",
              year: now.getFullYear(),
              entitledDays: daysToAdd,
              usedDays: 0,
              pendingDays: 0,
              carriedOverDays: 0
            }
          });
          console.log(`${emp.id} için ${daysToAdd} gün yıllık izin hakedişi tanımlandı.`);
        }
      }
    }

    console.log("Hakediş kontrolü tamamlandı.");
  } catch (err) {
    console.error("Cron hatası:", err);
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  runAccrual();
}
