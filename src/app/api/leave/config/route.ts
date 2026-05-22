import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const [config, rules] = await Promise.all([
      prisma.leaveConfig.findUnique({ where: { tenantId } }),
      prisma.leaveEntitlementRule.findMany({ where: { tenantId }, orderBy: { minYearsService: "asc" } })
    ]);

    return NextResponse.json({ config, rules });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { config: configIn, rules } = body;

    // Update config
    const config = await prisma.leaveConfig.upsert({
      where: { tenantId: tenantId! },
      update: {
        workOnSaturday: configIn.workOnSaturday,
        maxTeamAbsencePercent: configIn.maxTeamAbsencePercent,
        backupRequired: configIn.backupRequired,
        allowEmployeeBackupSuggest: configIn.allowEmployeeBackupSuggest,
        notifyBackupBeforeApproval: configIn.notifyBackupBeforeApproval,
        emailApprovalEnabled: configIn.emailApprovalEnabled,
        approvalExpiryHours: configIn.approvalExpiryHours,
        allowPastLeaveCancellation: configIn.allowPastLeaveCancellation,
        pastMonthLock: configIn.pastMonthLock
      } as any,
      create: {
        tenantId: tenantId!,
        workOnSaturday: configIn.workOnSaturday,
        maxTeamAbsencePercent: configIn.maxTeamAbsencePercent,
        backupRequired: configIn.backupRequired,
        allowEmployeeBackupSuggest: configIn.allowEmployeeBackupSuggest,
        notifyBackupBeforeApproval: configIn.notifyBackupBeforeApproval,
        emailApprovalEnabled: configIn.emailApprovalEnabled,
        approvalExpiryHours: configIn.approvalExpiryHours,
        allowPastLeaveCancellation: configIn.allowPastLeaveCancellation,
        pastMonthLock: configIn.pastMonthLock
      } as any
    });

    // Update rules (Delete and Re-create for simplicity in settings)
    await prisma.leaveEntitlementRule.deleteMany({ where: { tenantId: tenantId! } });
    if (rules && rules.length > 0) {
      await prisma.leaveEntitlementRule.createMany({
        data: rules.map((r: any) => ({
          tenantId: tenantId!,
          minYearsService: r.minYearsService,
          maxYearsService: r.maxYearsService,
          daysEntitled: r.daysEntitled,
          isActive: true
        }))
      });
    }

    return NextResponse.json({ success: true, config });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const role = session.user.role;
    if (!["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(role)) {
      return NextResponse.json({ error: "Bu işlemi yapmaya yetkiniz yok" }, { status: 403 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const body = await req.json();
    const { allowPastLeaveCancellation } = body;

    const config = await prisma.leaveConfig.update({
      where: { tenantId },
      data: {
        allowPastLeaveCancellation: allowPastLeaveCancellation ?? false
      }
    });

    return NextResponse.json({ success: true, config });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

