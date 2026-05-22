import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Tenant bulunamadı" }, { status: 400 });

    const [mailSettings, config] = await Promise.all([
      prisma.leaveMailSettings.findUnique({ where: { tenantId } }),
      prisma.leaveConfig.findUnique({ where: { tenantId } })
    ]);

    // Birleştirilmiş ayar objesi
    const settings = {
      ...(mailSettings || {}),
      ...(config || {}),
    };

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();

    const settings = await prisma.leaveMailSettings.update({
      where: { tenantId: tenantId! },
      data: body
    });

    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
