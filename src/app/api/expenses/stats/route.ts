import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth, subMonths, format } from "date-fns";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);

  try {
    // 1. Temel Sayılar
    const stats = await prisma.expense.groupBy({
      by: ['status'],
      where: { tenantId },
      _count: true,
      _sum: { amount: true }
    });

    // 2. Bu Ayki Onaylanan Toplam
    const approvedThisMonth = await prisma.expense.aggregate({
      where: {
        tenantId,
        status: 'APPROVED',
        createdAt: { gte: monthStart, lte: monthEnd }
      },
      _sum: { amount: true }
    });

    // 3. Kategori Dağılımı
    const categoryDist = await prisma.expense.groupBy({
      by: ['category'],
      where: { tenantId, status: 'APPROVED' },
      _sum: { amount: true },
      _count: true
    });

    // 4. Son 6 Aylık Trend
    const last6Months = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(now, i);
      const start = startOfMonth(d);
      const end = endOfMonth(d);
      const monthName = format(d, 'MMM');

      const sum = await prisma.expense.aggregate({
        where: {
          tenantId,
          status: 'APPROVED',
          createdAt: { gte: start, lte: end }
        },
        _sum: { amount: true }
      });

      last6Months.push({
        month: monthName,
        total: sum._sum.amount || 0
      });
    }

    return NextResponse.json({
      summary: stats,
      thisMonthTotal: approvedThisMonth._sum.amount || 0,
      categories: categoryDist.map(c => ({
        name: c.category,
        value: c._sum.amount || 0,
        count: c._count
      })),
      trend: last6Months
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
