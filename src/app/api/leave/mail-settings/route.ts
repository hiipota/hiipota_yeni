import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTenantId } from "@/lib/leave-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Tenant bulunamadÄ±" }, { status: 400 });

    const [mailSettings, config] = await Promise.all([
      prisma.leaveMailSettings.findUnique({ where: { tenantId } }),
      prisma.leaveConfig.findUnique({ where: { tenantId } })
    ]);

    // BirleÅŸtirilmiÅŸ ayar objesi
    const settings = {
      ...(mailSettings || {}),
      ...(config || {}),
    };

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatasÄ±" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = resolveTenantId(session, req);
    const body = await req.json();

    const settings = await prisma.leaveMailSettings.update({
      where: { tenantId: tenantId! },
      data: body
    });

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatasÄ±" }, { status: 500 });
  }
}

