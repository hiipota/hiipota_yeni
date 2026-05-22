import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");

    if (!employeeId) return NextResponse.json({ error: "Employee ID zorunludur" }, { status: 422 });

    const history = await prisma.leaveBalanceHistory.findMany({
      where: { 
        tenantId: session.user.tenantId!,
        leaveBalance: { employeeId }
      },
      orderBy: { createdAt: "desc" },
      include: {
        leaveBalance: { select: { leaveTypeCode: true, year: true } }
      }
    });

    return NextResponse.json({ history });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
