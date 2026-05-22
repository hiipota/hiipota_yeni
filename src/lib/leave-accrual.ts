import { prisma } from "@/lib/prisma";

/**
 * Calculates and updates leave entitlements for employees based on seniority rules.
 */
export async function processAccruals(tenantId: string) {
  const employees = await prisma.employee.findMany({
    where: { tenantId, employmentStatus: "ACTIVE" },
    select: { id: true, hireDate: true, birthDate: true }
  });

  const rules = await prisma.leaveEntitlementRule.findMany({
    where: { tenantId, isActive: true },
    orderBy: { minYearsService: "asc" }
  });

  const now = new Date();
  const currentYear = now.getFullYear();

  for (const employee of employees) {
    if (!employee.hireDate) continue;

    // Calculate seniority
    const seniorityYears = now.getFullYear() - employee.hireDate.getFullYear();
    const age = employee.birthDate ? (now.getFullYear() - employee.birthDate.getFullYear()) : 0;

    // Find applicable rule
    const rule = rules.find(r => 
      seniorityYears >= r.minYearsService && 
      (r.maxYearsService === null || seniorityYears < r.maxYearsService)
    );

    if (rule) {
      let days = rule.daysEntitled;
      
      // Apply age bonus if applicable (e.g., workers over 50 get more leave)
      if (rule.minAgeForBonus && age >= rule.minAgeForBonus) {
        days += rule.bonusDays;
      }

      // Upsert balance for current year
      const balance = await prisma.leaveBalance.upsert({
        where: {
          tenantId_employeeId_leaveTypeCode_year: {
            tenantId,
            employeeId: employee.id,
            leaveTypeCode: "ANNUAL",
            year: currentYear
          }
        },
        update: { entitledDays: days },
        create: {
          tenantId,
          employeeId: employee.id,
          leaveTypeCode: "ANNUAL",
          year: currentYear,
          entitledDays: days
        }
      });

      // Log accrual history if changed
      // (Optional: add more logic to detect changes)
    }
  }
}
