/**
 * 1 yıllık yoğun izin geçmişi seed scripti.
 * Çalıştır: npx ts-node --compiler-options {\"module\":\"CommonJS\"} src/scripts/seed_realistic_leave_year.ts
 */
import { PrismaClient } from "@prisma/client";
import {
  DEFAULT_LEAVE_TYPE_CODE,
  LEAVE_TYPE_CATALOG,
  LEGACY_LEAVE_CODE_ALIASES,
} from "../lib/leave-type-catalog";

const prisma = new PrismaClient();

const ANNUAL_REASONS = [
  "Yaz tatili planı",
  "Aile ziyareti",
  "Dinlenme",
  "Uzun hafta sonu kaçamağı",
  "Okul tatili ile birleştirme",
  "Yıl sonu tatili",
];

const EXCUSE_REASONS = [
  "Okul kayıt işlemleri",
  "Banka / resmi daire",
  "Ev taşıma",
  "Sağlık kontrolü (raporsuz)",
];

const SICK_REASONS = ["Grip — raporlu", "Mide enfeksiyonu", "Fizik tedavi seansları"];

const STATUS_POOL: { status: string; weight: number }[] = [
  { status: "APPROVED", weight: 82 },
  { status: "PENDING", weight: 8 },
  { status: "REJECTED", weight: 5 },
  { status: "CANCELLED", weight: 5 },
];

function pickWeighted<T extends { weight: number }>(items: T[]): T {
  const total = items.reduce((s, i) => s + i.weight, 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function addWorkingDays(start: Date, days: number): Date {
  const d = new Date(start);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) added++;
  }
  return d;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

async function seedAllLeaveTypes() {
  const tenants = await prisma.tenant.findMany({ select: { id: true, name: true } });
  const year = new Date().getFullYear();

  for (const tenant of tenants) {
    if (tenant.id === "SYSTEM") continue;

    for (const entry of LEAVE_TYPE_CATALOG) {
      await prisma.leaveType.upsert({
        where: { tenantId_code: { tenantId: tenant.id, code: entry.code } },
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
        },
      });
    }

    for (const [legacy] of Object.entries(LEGACY_LEAVE_CODE_ALIASES)) {
      await prisma.leaveType.updateMany({
        where: { tenantId: tenant.id, code: legacy },
        data: { isActive: false, status: "ARCHIVED" },
      });
    }

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id, employmentStatus: "ACTIVE" },
      select: { id: true, hireDate: true },
    });

    for (const employee of employees) {
      const yearsOfService = employee.hireDate
        ? Math.floor(
            (Date.now() - new Date(employee.hireDate).getTime()) / (365.25 * 24 * 3600 * 1000)
          )
        : 0;
      const entitled = yearsOfService >= 5 ? 20 : 14;

      await prisma.leaveBalance.upsert({
        where: {
          tenantId_employeeId_leaveTypeCode_year: {
            tenantId: tenant.id,
            employeeId: employee.id,
            leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
            year,
          },
        },
        update: {},
        create: {
          tenantId: tenant.id,
          employeeId: employee.id,
          leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
          year,
          entitledDays: entitled,
          usedDays: 0,
          pendingDays: 0,
          carriedOverDays: yearsOfService >= 3 ? 3 : 0,
        },
      });
    }
  }

  return tenants.filter((t) => t.id !== "SYSTEM").length;
}

async function main() {
  console.log("=== 1) İzin türleri (22 adet) ===");
  const tenantCount = await seedAllLeaveTypes();
  console.log(`${tenantCount} şirket için ${LEAVE_TYPE_CATALOG.length} tür tanımlandı.`);

  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  let totalRequests = 0;

  const tenants = await prisma.tenant.findMany({
    where: { id: { not: "SYSTEM" } },
    select: { id: true, name: true },
  });

  console.log("\n=== 2) 1 yıllık örnek talepler ===");

  for (const tenant of tenants) {
    const leaveTypes = await prisma.leaveType.findMany({
      where: { tenantId: tenant.id, isActive: true, status: "ACTIVE" },
    });
    const typeByCode = Object.fromEntries(leaveTypes.map((t) => [t.code, t]));

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id, employmentStatus: "ACTIVE" },
      select: { id: true, gender: true },
    });

    if (employees.length === 0) continue;

    const existingCount = await prisma.leaveRequest.count({
      where: { tenantId: tenant.id, createdAt: { gte: startOfYear } },
    });
    if (existingCount > 80) {
      console.log(`  ${tenant.name}: ${existingCount} talep mevcut, atlandı.`);
      continue;
    }

    for (const emp of employees) {
      const seed = hashSeed(emp.id);
      const count = 6 + (seed % 8);

      for (let r = 0; r < count; r++) {
        const month = r % 12;
        const day = 1 + ((seed + r * 7) % 25);
        const start = new Date(year, month, day);
        if (start > now) continue;

        let typeCode = DEFAULT_LEAVE_TYPE_CODE;
        let duration = 1 + ((seed + r) % 5);
        let reason = ANNUAL_REASONS[r % ANNUAL_REASONS.length];
        const roll = (seed + r * 13) % 100;

        if (roll < 8 && typeByCode.SICK) {
          typeCode = "SICK";
          duration = 1 + (r % 3);
          reason = SICK_REASONS[r % SICK_REASONS.length];
        } else if (roll < 14 && typeByCode.EXCUSE) {
          typeCode = "EXCUSE";
          duration = 1;
          reason = EXCUSE_REASONS[r % EXCUSE_REASONS.length];
        } else if (roll < 16 && typeByCode.MARRIAGE) {
          typeCode = "MARRIAGE";
          duration = 3;
          reason = "Evlilik töreni";
        } else if (roll < 18 && typeByCode.BEREAVEMENT_1) {
          typeCode = "BEREAVEMENT_1";
          duration = 3;
          reason = "1. derece yakın vefatı";
        } else if (roll < 19 && emp.gender === "MALE" && typeByCode.PATERNITY) {
          typeCode = "PATERNITY";
          duration = 5;
          reason = "Doğum — babalık izni";
        } else if (roll < 20 && emp.gender === "FEMALE" && typeByCode.MATERNITY) {
          typeCode = "MATERNITY";
          duration = 10;
          reason = "Doğum izni başlangıcı";
        } else if (roll < 21 && emp.gender === "FEMALE" && typeByCode.BREASTFEEDING) {
          typeCode = "BREASTFEEDING";
          duration = 1;
          reason = "Süt izni";
        } else if (roll < 22 && emp.gender === "FEMALE" && typeByCode.PREGNANCY_CHECKUP) {
          typeCode = "PREGNANCY_CHECKUP";
          duration = 1;
          reason = "Hamilelik kontrol randevusu";
        } else if (roll < 23 && typeByCode.BEREAVEMENT_2) {
          typeCode = "BEREAVEMENT_2";
          duration = 1;
          reason = "2. derece vefat";
        } else if (roll < 24 && typeByCode.ADOPTION) {
          typeCode = "ADOPTION";
          duration = 7;
          reason = "Evlat edinme izni";
        } else if (roll < 25 && typeByCode.UNPAID) {
          typeCode = "UNPAID";
          duration = 3;
          reason = "Kişisel nedenler — ücretsiz";
        } else if (roll < 26 && typeByCode.TRAINING) {
          typeCode = "TRAINING";
          duration = 2;
          reason = "Sertifikasyon eğitimi";
        } else if (roll < 27 && typeByCode.COMP_TIME) {
          typeCode = "COMP_TIME";
          duration = 1;
          reason = "Mesai denkleştirme";
        } else if (roll < 28 && typeByCode.TRAVEL) {
          typeCode = "TRAVEL";
          duration = 1;
          reason = "Bayram yol izni";
        } else if (roll < 29 && typeByCode.RELOCATION) {
          typeCode = "RELOCATION";
          duration = 1;
          reason = "Şehir değiştirme";
        } else if (roll < 30 && typeByCode.PUBLIC_DUTY) {
          typeCode = "PUBLIC_DUTY";
          duration = 1;
          reason = "Mahkeme celbi";
        } else if (roll < 31 && typeByCode.DISASTER) {
          typeCode = "DISASTER";
          duration = 2;
          reason = "Deprem sonrası mazeret";
        } else if (roll < 32 && typeByCode.ADMIN) {
          typeCode = "ADMIN";
          duration = 1;
          reason = "İdari izin — şirket kararı";
        } else if (roll < 33 && typeByCode.NURSING) {
          typeCode = "NURSING";
          duration = 1;
          reason = "Engelli çocuk bakımı";
        } else if (roll < 34 && emp.gender === "MALE" && typeByCode.MILITARY) {
          typeCode = "MILITARY";
          duration = 5;
          reason = "Askerlik izni";
        } else if (roll < 35 && typeByCode.SABBATICAL) {
          typeCode = "SABBATICAL";
          duration = 5;
          reason = "Proje arası";
        }

        const leaveType = typeByCode[typeCode] ?? typeByCode[DEFAULT_LEAVE_TYPE_CODE];
        if (!leaveType) continue;

        const end = addWorkingDays(start, Math.max(1, duration));
        const status = pickWeighted(STATUS_POOL).status;
        const isHalfDay = typeCode === DEFAULT_LEAVE_TYPE_CODE && r % 7 === 0;

        await prisma.leaveRequest.create({
          data: {
            tenantId: tenant.id,
            employeeId: emp.id,
            leaveTypeId: leaveType.id,
            leaveTypeCode: leaveType.code,
            startDate: start,
            endDate: end,
            workingDays: isHalfDay ? 0.5 : duration,
            status,
            reason,
            isHalfDay,
            createdAt: new Date(start.getTime() - 2 * 24 * 3600 * 1000),
          },
        });
        totalRequests++;
      }

      const used = await prisma.leaveRequest.aggregate({
        where: {
          tenantId: tenant.id,
          employeeId: emp.id,
          leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
          status: "APPROVED",
          startDate: { gte: startOfYear },
        },
        _sum: { workingDays: true },
      });
      const pending = await prisma.leaveRequest.aggregate({
        where: {
          tenantId: tenant.id,
          employeeId: emp.id,
          leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
          status: "PENDING",
          startDate: { gte: startOfYear },
        },
        _sum: { workingDays: true },
      });

      await prisma.leaveBalance.updateMany({
        where: {
          tenantId: tenant.id,
          employeeId: emp.id,
          leaveTypeCode: DEFAULT_LEAVE_TYPE_CODE,
          year,
        },
        data: {
          usedDays: used._sum.workingDays ?? 0,
          pendingDays: pending._sum.workingDays ?? 0,
        },
      });
    }

    console.log(`  ${tenant.name}: ${employees.length} personel işlendi.`);
  }

  console.log(`\nToplam ${totalRequests} yeni talep oluşturuldu.`);
  console.log("İzin türleri: yıllık, hastalık, mazeret, evlilik, vefat (1/2), doğum, babalık, süt, …");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
