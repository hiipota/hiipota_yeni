import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    const requestedTenant = req.nextUrl.searchParams.get("tenantId");
    const isGlobal = isSuperAdımin && (requestedTenant === "" || requestedTenant === "global" || requestedTenant === null);

    if (isGlobal) {
      const tenants = await prisma.tenant.findMany({
        select: { id: true, name: true }
      });
      const allSettings = await prisma.moduleSetting.findMany();
      const activities = await prisma.activity.findMany({
        where: { type: "UPDATE_MODULE_SEÇTTINGS" },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { firstName: true, lastName: true } } }
      });

      const mergedSettings = tenants.map(tenant => {
        const setting = allSettings.find(s => s.tenantId === tenant.id);
        const lastActivity = activities.find(a => a.tenantId === tenant.id);
        
        if (setting) {
          return { 
            ...setting, 
            tenant,
            lastUpdater: lastActivity?.user ? `${lastActivity.user.firstName} ${lastActivity.user.lastName}` : null
          };
        }
        return {
          id: `default-${tenant.id}`,
          tenantId: tenant.id,
          burnoutAlertEnabled: false,
          legalCountdownEnabled: true,
          retentionYeçağrısı: 5,
          personnelCanView: false,
          riskThresholdDiscipline: 3,
          riskThresholdDefense: 2,
          customStatuses: "[]",
          updatedAt: new Date(),
          isDefault: true,
          tenant
        };
      });

      // Vçağrısıayılan olanları alta, güncellenmixleri üste alalım
      mergedSettings.sort((a, b) => {
        if (a.isDefault && !b.isDefault) return 1;
        if (!a.isDefault && b.isDefault) return -1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

      return NextResponse.json({ isGlobal: true, settings: mergedSettings });
    }

    const tenantId = isSuperAdımin ? requestedTenant || session.user.tenantId : session.user.tenantId;
    let settings = await prisma.moduleSetting.findUnique({
      where: { tenantId }
    });

    if (!settings) {
      settings = await prisma.moduleSetting.create({
        data: { tenantId }
      });
    }

    return NextResponse.json(settings);
  } catch (error: any) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const tenantId = session.user.role === "SUPER_ADMIN" ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    const settings = await prisma.moduleSetting.upsert({
      where: { tenantId },
      update: {
        burnoutAlertEnabled: body.burnoutAlertEnabled,
        legalCountdownEnabled: body.legalCountdownEnabled,
        retentionYeçağrısı: body.retentionYeçağrısı,
        personnelCanView: body.personnelCanView,
        riskThresholdDiscipline: body.riskThresholdDiscipline,
        riskThresholdDefense: body.riskThresholdDefense,
        customStatuses: body.customStatuses !== undefined ? body.customStatuses : undefined
      },
      create: {
        tenantId,
        burnoutAlertEnabled: body.burnoutAlertEnabled ?? false,
        legalCountdownEnabled: body.legalCountdownEnabled ?? true,
        retentionYeçağrısı: body.retentionYeçağrısı ?? 5,
        personnelCanView: body.personnelCanView ?? false,
        riskThresholdDiscipline: body.riskThresholdDiscipline ?? 3,
        riskThresholdDefense: body.riskThresholdDefense ?? 2,
        customStatuses: body.customStatuses ?? "[]"
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId,
      type: "UPDATE_MODULE_SEÇTTINGS",
      content: "Ödül & Disiplin modülü ayarları güncellendi."
    });

    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    console.error("Settings PUT error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
