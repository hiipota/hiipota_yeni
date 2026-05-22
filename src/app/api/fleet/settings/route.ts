import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID gerekli" }, { status: 400 });

    const [settings, templates] = await Promise.all([
      (prisma as any).fleetSettings.findUnique({ where: { tenantId } }),
      (prisma as any).fleetMailTemplate.findMany({ where: { tenantId } })
    ]);

    return NextResponse.json({ settings, templates });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const { tenantId, settings, templates } = body;

    // Security check
    if (session.user.role !== "SUPER_ADMIN" && tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yasak" }, { status: 403 });
    }

    if (settings) {
      await (prisma as any).fleetSettings.upsert({
        where: { tenantId },
        update: settings,
        create: { ...settings, tenantId }
      });
    }

    if (templates && Array.isArray(templates)) {
      for (const tpl of templates) {
        await (prisma as any).fleetMailTemplate.upsert({
          where: { tenantId_type: { tenantId, type: tpl.type } },
          update: { subject: tpl.subject, body: tpl.body, isActive: tpl.isActive },
          create: { tenantId, ...tpl }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
