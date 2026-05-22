import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Kıdem ve yaşa göre hak edilen izin günü hesaplar
 */
function calculateEntitledDays(
  hireDate: Date,
  birthDate: Date | null,
  rules: { minYearsService: number; maxYearsService: number | null; daysEntitled: number; minAgeForBonus: number | null; bonusDays: number }[]
): { entitledDays: number; yearsOfService: number; ageBonus: number; rule: string } {
  const now = new Date();
  const yearsOfService = Math.floor((now.getTime() - hireDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25));
  const age = birthDate ? Math.floor((now.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25)) : null;

  const matchedRule = rules.find((r) => {
    const minOk = yearsOfService >= r.minYearsService;
    const maxOk = r.maxYearsService === null || yearsOfService < r.maxYearsService;
    return minOk && maxOk;
  });

  if (!matchedRule) {
    return { entitledDays: 14, yearsOfService, ageBonus: 0, rule: "Varsayılan (14 gün)" };
  }

  const ageBonus = (age !== null && matchedRule.minAgeForBonus !== null && age >= matchedRule.minAgeForBonus)
    ? matchedRule.bonusDays
    : 0;

  return {
    entitledDays: matchedRule.daysEntitled + ageBonus,
    yearsOfService,
    ageBonus,
    rule: `${matchedRule.minYearsService}-${matchedRule.maxYearsService ?? "üzeri"} yıl: ${matchedRule.daysEntitled} gün`,
  };
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const year = searchParams.get("year") ? parseInt(searchParams.get("year")!) : new Date().getFullYear();

    if (!employeeId) return NextResponse.json({ error: "Personel ID zorunludur" }, { status: 422 });

    // Yetki: kendi bakiyesini veya HR/Admin başkasının bakiyesini görebilir
    const employee = await prisma.employee.findFirst({ where: { id: employeeId, tenantId: tenantId! } });
    if (!employee) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });

    // Hak ediş kuralları
    const rules = await prisma.leaveEntitlementRule.findMany({
      where: { tenantId: tenantId!, isActive: true },
      orderBy: { minYearsService: "asc" },
    });

    const seniorityRefDate = employee.seniorityDate || employee.hireDate;

    let entitlementInfo = null;
    if (seniorityRefDate) {
      entitlementInfo = calculateEntitledDays(
        new Date(seniorityRefDate),
        employee.birthDate ? new Date(employee.birthDate) : null,
        rules
      );
    }

    // Mevcut bakiye
    let balance = await prisma.leaveBalance.findUnique({
      where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: tenantId!, employeeId, leaveTypeCode: "ANNUAL_PAID", year } },
    });

    // Bakiye yoksa oluştur (hak ediş hesabına göre)
    if (!balance && entitlementInfo) {
      balance = await prisma.leaveBalance.create({
        data: {
          tenantId: tenantId!,
          employeeId,
          leaveTypeCode: "ANNUAL_PAID",
          year,
          entitledDays: entitlementInfo.entitledDays,
          usedDays: 0,
          pendingDays: 0,
          carriedOverDays: 0,
        },
      });
    }

    const remaining = balance
      ? balance.entitledDays + balance.carriedOverDays - balance.usedDays - balance.pendingDays
      : 0;

    const nextDate = seniorityRefDate ? new Date(seniorityRefDate) : null;
    let nextEntitlementDate = null;
    if (nextDate) {
      const today = new Date();
      nextDate.setFullYear(today.getFullYear());
      if (nextDate < today) {
        nextDate.setFullYear(today.getFullYear() + 1);
      }
      nextEntitlementDate = nextDate.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" });
    }

    return NextResponse.json({
      balance,
      entitlementInfo: entitlementInfo ? { ...entitlementInfo, nextEntitlementDate } : null,
      remaining: Math.max(0, remaining),
      year,
    });
  } catch (error) {
    console.error("[GET /api/leave/balance]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
