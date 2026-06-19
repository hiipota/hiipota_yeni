import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const tenantId = session.user.role === "SUPER_ADMIN" 
      ? req.nextUrl.searchParams.get("tenantId") 
      : session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID eksik" }, { status: 400 });

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { moduleManagers: true, activeModules: true, menuOrder: true }
    });

    return NextResponse.json({ 
      moduleManagers: JSON.parse(tenant?.moduleManagers || "{}"),
      activeModules: JSON.parse(tenant?.activeModules || "[]"),
      menuOrder: JSON.parse(tenant?.menuOrder || "[]")
    });
  } catch (error: any) {
    console.error("[MODULE_MANAGERS_GET_ERROR]", error);
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const targetTenantId = session.user.role === "SUPER_ADMIN" ? body.tenantId : session.user.tenantId;

    if (!targetTenantId) return NextResponse.json({ error: "Tenant ID eksik" }, { status: 400 });

    await prisma.tenant.update({
      where: { id: targetTenantId },
      data: { moduleManagers: JSON.stringify(body.moduleManagers) }
    });

    await logSettingsChange({
      tenantId: targetTenantId,
      userId: session.user.id,
      area: "MODULE_MANAGERS",
      summary: "Modül sorumluları güncellendi",
      changes: { moduleManagers: body.moduleManagers },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[MODULE_MANAGERS_POST_ERROR]", error);
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}
