import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const department = searchParams.get("department");

    if (!start || !end) return NextResponse.json({ error: "Tarih aralığı zorunludur" }, { status: 422 });

    const conflicts = await prisma.leaveRequest.findMany({
      where: {
        tenantId: session.user.tenantId!,
        status: { in: ["APPROVED", "PENDING"] },
        startDate: { lte: new Date(end) },
        endDate: { gte: new Date(start) },
        ...(department ? { employee: { department } } : {})
      },
      include: {
        employee: { select: { firstName: true, lastName: true, department: true } },
        leaveType: { select: { name: true, color: true } }
      }
    });

    return NextResponse.json({ conflicts });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
