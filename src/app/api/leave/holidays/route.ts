import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const holidays = await prisma.publicHoliday.findMany({
      where: { tenantId },
      orderBy: { date: "asc" }
    });

    return NextResponse.json({ holidays });
  } catch (error) {
    console.error("[GET /api/leave/holidays]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const tenantId = session.user.tenantId;
    const { name, date, isRecurring } = await req.json();

    const holiday = await prisma.publicHoliday.create({
      data: {
        tenantId: tenantId!,
        name,
        date: new Date(date),
        isRecurring: isRecurring ?? true,
        year: isRecurring ? null : new Date(date).getFullYear()
      }
    });

    return NextResponse.json({ holiday });
  } catch (error) {
    console.error("[POST /api/leave/holidays]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
