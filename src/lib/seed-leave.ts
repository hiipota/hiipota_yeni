import { prisma } from "@/lib/prisma";
import {
  DEFAULT_LEAVE_TYPE_CODE,
  LEAVE_TYPE_CATALOG,
  LEGACY_LEAVE_CODE_ALIASES,
} from "@/lib/leave-type-catalog";
import { getLeaveFormFieldDefaults } from "@/lib/leave-type-form-fields";

function catalogFormFields(code: string) {
  const f = getLeaveFormFieldDefaults(code);
  return {
    enforceMinNotice: f.enforceMinNotice,
    reasonFieldLabel: f.reasonFieldLabel,
    reasonFieldPlaceholder: f.reasonFieldPlaceholder,
    reasonFieldRequired: f.reasonFieldRequired,
  };
}

async function backfillFormFieldsIfMissing(tenantId: string, code: string) {
  const row = await prisma.leaveType.findUnique({
    where: { tenantId_code: { tenantId, code } },
    select: { id: true, reasonFieldLabel: true },
  });
  if (!row || row.reasonFieldLabel) return;
  await prisma.leaveType.update({
    where: { id: row.id },
    data: catalogFormFields(code),
  });
}

/**
 * Tüm şirketler için standart izin türlerini oluşturur/günceller ve
 * yıllık izin bakiyelerini (yeni personel için) açar.
 */
export async function seedLeaveTypesAndBalances(options?: { year?: number }) {
  const tenants = await prisma.tenant.findMany({ select: { id: true, name: true } });
  const currentYear = options?.year ?? new Date().getFullYear();

  for (const tenant of tenants) {
    if (tenant.id === "SYSTEM") continue;

    for (const entry of LEAVE_TYPE_CATALOG) {
      await prisma.leaveType.upsert({
        where: {
          tenantId_code: { tenantId: tenant.id, code: entry.code },
        },
        update: {
          name: entry.name,
          description: entry.description,
          color: entry.color,
          maxDaysPerYear: entry.maxDaysPerYear,
          minNoticeDays: entry.minNoticeDays,
          isPaid: entry.isPaid,
          requiresApproval: entry.requiresApproval,
          allowHalfDay: entry.allowHalfDay,
          deductsFromBalance: entry.deductsFromBalance,
          countsWeekends: entry.countsWeekends,
          isLegalLocked: entry.isLegalLocked,
          isCustom: entry.isCustom,
          gender: entry.gender,
          isActive: true,
          status: "ACTIVE",
        },
        create: {
          tenantId: tenant.id,
          name: entry.name,
          code: entry.code,
          description: entry.description,
          color: entry.color,
          maxDaysPerYear: entry.maxDaysPerYear,
          minNoticeDays: entry.minNoticeDays,
          isPaid: entry.isPaid,
          requiresApproval: entry.requiresApproval,
          allowHalfDay: entry.allowHalfDay,
          deductsFromBalance: entry.deductsFromBalance,
          countsWeekends: entry.countsWeekends,
          isLegalLocked: entry.isLegalLocked,
          isCustom: entry.isCustom,
          gender: entry.gender,
          isActive: true,
          status: "ACTIVE",
          ...catalogFormFields(entry.code),
        },
      });
      await backfillFormFieldsIfMissing(tenant.id, entry.code);
    }

    // Eski kod adlarıyla oluşturulmuş türleri arşivle
    for (const [legacy, canonical] of Object.entries(LEGACY_LEAVE_CODE_ALIASES)) {
      if (legacy === canonical) continue;
      await prisma.leaveType.updateMany({
        where: { tenantId: tenant.id, code: legacy },
        data: { isActive: false, status: "ARCHIVED" },
      });
    }

    await prisma.leaveType.updateMany({
      where: {
        tenantId: tenant.id,
        name: { in: ["Yıllık İzin", "Yıllık izin"] },
        code: { not: DEFAULT_LEAVE_TYPE_CODE },
      },
      data: { status: "ARCHIVED", isActive: false },
    });

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id, employmentStatus: "ACTIVE" },
      select: { id: true, hireDate: true },
    });

    const annualEntry = LEAVE_TYPE_CATALOG.find((e) => e.code === DEFAULT_LEAVE_TYPE_CODE);
    const defaultEntitlement = annualEntry?.maxDaysPerYear ?? 14;

    for (const employee of employees) {
      const yearsOfService = employee.hireDate
        ? Math.floor(
            (Date.now() - new Date(employee.hireDate).getTime()) / (365.25 * 24 * 3600 * 1000)
          )
        : 0;
      const entitled =
        yearsOfService >= 5 ? Math.max(defaultEntitlement, 20) : defaultEntitlement;

      await prisma.leaveBalance.upsert({
        where: {
          tenantId_employeeId_leaveTypeCode_year: {
            tenantId: tenant.id,
            employeeId: employee.id,
            leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
            year: currentYear,
          },
        },
        update: {},
        create: {
          tenantId: tenant.id,
          employeeId: employee.id,
          leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
          year: currentYear,
          entitledDays: entitled,
          usedDays: 0,
          pendingDays: 0,
          carriedOverDays: yearsOfService >= 3 ? 3 : 0,
        },
      });
    }
  }

  return { tenantCount: tenants.length, typeCount: LEAVE_TYPE_CATALOG.length };
}

/** Tek tenant için katalogdaki tüm izin türlerini oluşturur/günceller */
export async function ensureTenantLeaveTypes(tenantId: string) {
  if (tenantId === "SYSTEM") return;

  for (const entry of LEAVE_TYPE_CATALOG) {
    await prisma.leaveType.upsert({
      where: { tenantId_code: { tenantId, code: entry.code } },
      update: {
        name: entry.name,
        description: entry.description,
        color: entry.color,
        maxDaysPerYear: entry.maxDaysPerYear,
        minNoticeDays: entry.minNoticeDays,
        isPaid: entry.isPaid,
        requiresApproval: entry.requiresApproval,
        allowHalfDay: entry.allowHalfDay,
        deductsFromBalance: entry.deductsFromBalance,
        countsWeekends: entry.countsWeekends,
        isLegalLocked: entry.isLegalLocked,
        isCustom: entry.isCustom,
        gender: entry.gender,
        isActive: true,
        status: "ACTIVE",
      },
      create: {
        tenantId,
        name: entry.name,
        code: entry.code,
        description: entry.description,
        color: entry.color,
        maxDaysPerYear: entry.maxDaysPerYear,
        minNoticeDays: entry.minNoticeDays,
        isPaid: entry.isPaid,
        requiresApproval: entry.requiresApproval,
        allowHalfDay: entry.allowHalfDay,
        deductsFromBalance: entry.deductsFromBalance,
        countsWeekends: entry.countsWeekends,
        isLegalLocked: entry.isLegalLocked,
        isCustom: entry.isCustom,
        gender: entry.gender,
        isActive: true,
        status: "ACTIVE",
        ...catalogFormFields(entry.code),
      },
    });
    await backfillFormFieldsIfMissing(tenantId, entry.code);
  }

  for (const [legacy] of Object.entries(LEGACY_LEAVE_CODE_ALIASES)) {
    await prisma.leaveType.updateMany({
      where: { tenantId, code: legacy },
      data: { isActive: false, status: "ARCHIVED" },
    });
  }
}
