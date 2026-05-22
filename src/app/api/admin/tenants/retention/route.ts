import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { tenantId, days } = await req.json();

    if (!tenantId || typeof days !== 'number') {
      return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }

    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: { logRetentionDays: days }
    });

    await logActivity({
      tenantId: "SYSTEM",
      userId: session.user.id,
      type: "SETTING_UPDATE",
      category: "SYSTEM",
      content: `${tenant.name} şirketi için log saklama süresi ${days} gün olarak güncellendi.`,
      metadata: { tenantId, days }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Hata" }, { status: 500 });
  }
}
