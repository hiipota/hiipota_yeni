import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");

    const logs = await prisma.leaveMailLog.findMany({
      where: { 
        tenantId: tenantId!,
        ...(status ? { status } : {})
      },
      orderBy: { sentAt: "desc" },
      take: 20
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const body = await req.json();

    if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

    const log = await prisma.leaveMailLog.update({
      where: { id },
      data: { status: body.status }
    });

    return NextResponse.json({ log });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
