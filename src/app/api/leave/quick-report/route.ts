import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const tenantId = searchParams.get("tenantId");
    const type = searchParams.get("type");

    if (!tenantId || !type) {
      return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
    }

    let data: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (type === "balance") {
      const balances = await prisma.leaveBalance.findMany({
        where: { tenantId, year: today.getFullYear() },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { entitledDays: 'desc' },
        take: 10
      });
      data = balances.map(b => ({
        label: `${b.employee.firstName} ${b.employee.lastName}`,
        value: `${b.entitledDays + b.carriedOverDays - b.usedDays - b.pendingDays} GÜN`
      }));
    } else if (type === "today") {
      const leaves = await prisma.leaveRequest.findMany({
        where: { 
          tenantId, 
          status: "APPROVED",
          startDate: { lte: today },
          endDate: { gte: today }
        },
        include: { employee: { select: { firstName: true, lastName: true } } }
      });
      data = leaves.map(l => ({
        label: `${l.employee.firstName} ${l.employee.lastName}`,
        value: "İzinli"
      }));
    } else if (type === "next10") {
      const future = new Date(today);
      future.setDate(today.getDate() + 10);
      const leaves = await prisma.leaveRequest.findMany({
        where: {
          tenantId,
          status: "APPROVED",
          startDate: { gte: today, lte: future }
        },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { startDate: 'asc' }
      });
      data = leaves.map(l => ({
        label: `${l.employee.firstName} ${l.employee.lastName}`,
        value: l.startDate.toLocaleDateString("tr-TR")
      }));
    } else if (type === "thisMonth") {
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const leaves = await prisma.leaveRequest.findMany({
        where: {
          tenantId,
          status: "APPROVED",
          startDate: { gte: monthStart, lte: monthEnd }
        },
        include: { employee: { select: { firstName: true, lastName: true } } }
      });
      data = leaves.map(l => ({
        label: `${l.employee.firstName} ${l.employee.lastName}`,
        value: `${l.workingDays} GÜN`
      }));
    } else if (type === "next3Months") {
      const future = new Date(today);
      future.setMonth(today.getMonth() + 3);
      const leaves = await prisma.leaveRequest.findMany({
        where: {
          tenantId,
          status: "APPROVED",
          startDate: { gte: today, lte: future }
        },
        include: { employee: { select: { firstName: true, lastName: true } } },
        orderBy: { startDate: 'asc' }
      });
      data = leaves.map(l => ({
        label: `${l.employee.firstName} ${l.employee.lastName}`,
        value: l.startDate.toLocaleDateString("tr-TR")
      }));
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error("[GET /api/leave/quick-report]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
