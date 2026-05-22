import { prisma } from "@/lib/prisma";

/**
 * Ensures standard leave types exist for all companies and populates balances for all employees.
 */
export async function seedLeaveTypesAndBalances() {
  const tenants = await prisma.tenant.findMany();
  
  const standardTypes = [
    { name: "Yıllık Ücretli İzin", code: "ANNUAL_PAID", maxDays: 14, color: "#4f46e5", isLegalLocked: true },
    { name: "Hastalık İzni", code: "SICK", maxDays: 0, color: "#ef4444", isLegalLocked: true },
    { name: "Mazeret İzni", code: "EXCUSE", maxDays: 5, color: "#f59e0b", isLegalLocked: false },
    { name: "Evlilik İzni", code: "MARRIAGE", maxDays: 3, color: "#ec4899", isLegalLocked: true },
    { name: "Vefat İzni", code: "BEREAVEMENT", maxDays: 3, color: "#64748b", isLegalLocked: true },
    { name: "Doğum İzni", code: "MATERNITY", maxDays: 112, color: "#8b5cf6", isLegalLocked: true },
  ];

  const currentYear = new Date().getFullYear();

  for (const tenant of tenants) {
    for (const type of standardTypes) {
      // 1. Ensure LeaveType exists for this tenant
      const leaveType = await prisma.leaveType.upsert({
        where: { 
          tenantId_code: { tenantId: tenant.id, code: type.code } 
        },
        update: { 
          name: type.name, 
          color: type.color, 
          isLegalLocked: type.isLegalLocked,
          isActive: true,
          status: "ACTIVE"
        },
        create: {
          tenantId: tenant.id,
          name: type.name,
          code: type.code,
          maxDaysPerYear: type.maxDays,
          color: type.color,
          isLegalLocked: type.isLegalLocked,
          isActive: true,
          status: "ACTIVE"
        }
      });

      // 2. Populate Balances for all employees in this tenant for this type
      const employees = await prisma.employee.findMany({
        where: { tenantId: tenant.id, employmentStatus: "ACTIVE" }
      });

      for (const employee of employees) {
        await prisma.leaveBalance.upsert({
          where: {
            tenantId_employeeId_leaveTypeCode_year: {
              tenantId: tenant.id,
              employeeId: employee.id,
              leaveTypeCode: type.code,
              year: currentYear
            }
          },
          update: {}, // Don't overwrite existing balances
          create: {
            tenantId: tenant.id,
            employeeId: employee.id,
            leaveTypeCode: type.code,
            year: currentYear,
            entitledDays: type.maxDays,
            usedDays: 0,
            remainingDays: type.maxDays
          }
        });
      }
    }

    // 3. Remove/Archive the redundant "Yıllık İzin" if it exists and is different from "ANNUAL_PAID"
    await prisma.leaveType.updateMany({
      where: {
        tenantId: tenant.id,
        name: "Yıllık İzin",
        code: { not: "ANNUAL_PAID" }
      },
      data: { status: "ARCHIVED", isActive: false }
    });
  }
}
