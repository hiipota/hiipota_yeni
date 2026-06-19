import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const requestedTenant = req.nextUrl.searchParams.get("tenantId");
    const isGlobal = isSuperAdmin && (requestedTenant === "" || requestedTenant === "global" || requestedTenant === null);

    if (isGlobal) {
      const tenants = await prisma.tenant.findMany({
        select: { id: true, name: true }
      });
      const allSettings = await prisma.moduleSetting.findMany();
      const activities = await prisma.activity.findMany({
        where: { type: "UPDATE_MODULE_SETTINGS" },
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
          retentionYears: 5,
          personnelCanView: false,
          riskThresholdDiscipline: 3,
          riskThresholdDefense: 2,
          customStatuses: "[]",
          updatedAt: new Date(),
          isDefault: true,
          tenant
        };
      });

      // Varsayılan olanları alta, güncellenmişleri üste alalım
      mergedSettings.sort((a, b) => {
        if (a.isDefault && !b.isDefault) return 1;
        if (!a.isDefault && b.isDefault) return -1;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });

      return NextResponse.json({ isGlobal: true, settings: mergedSettings });
    }

    const tenantId = isSuperAdmin ? requestedTenant || session.user.tenantId : session.user.tenantId;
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
    return NextResponse.json({ error: "Sistem hatası" }, { status: 500 });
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
        retentionYears: body.retentionYears,
        personnelCanView: body.personnelCanView,
        riskThresholdDiscipline: body.riskThresholdDiscipline,
        riskThresholdDefense: body.riskThresholdDefense,
        customStatuses: body.customStatuses !== undefined ? body.customStatuses : undefined
      },
      create: {
        tenantId,
        burnoutAlertEnabled: body.burnoutAlertEnabled ?? false,
        legalCountdownEnabled: body.legalCountdownEnabled ?? true,
        retentionYears: body.retentionYears ?? 5,
        personnelCanView: body.personnelCanView ?? false,
        riskThresholdDiscipline: body.riskThresholdDiscipline ?? 3,
        riskThresholdDefense: body.riskThresholdDefense ?? 2,
        customStatuses: body.customStatuses ?? "[]"
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId,
      type: "UPDATE_MODULE_SETTINGS",
      content: "Ödül & Disiplin modülü ayarları güncellendi."
    });

    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    console.error("Settings PUT error:", error);
    return NextResponse.json({ error: "Sistem hatası" }, { status: 500 });
  }
}
