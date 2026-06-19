import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { subMonths, format, startOfMonth, endOfMonth } from "date-fns";
import { tr } from "date-fns/locale";

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    if (!MANAGE_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const { searchParams } = req.nextUrl;
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    
    // For super admin, if they pass a tenantId, use it. If not, don't filter by tenant (global stats).
    // For non-super admin, always filter by their tenant.
    let tenantId = session.user.tenantId;
    if (isSuperAdmin) {
      const requestedTenant = searchParams.get("tenantId");
      if (requestedTenant) tenantId = requestedTenant;
      else tenantId = null; // null means global
    }

    const where: any = { isDeleted: false };
    if (tenantId) where.tenantId = tenantId;

    // 1. KPI Counts
    const [totalDiscipline, totalReward, newWhistleblowing, pendingDefense] = await Promise.all([
      prisma.disciplineRecord.count({ where }),
      prisma.rewardRecord.count({ where }),
      prisma.whistleblowingTicket.count({ where: { ...(!tenantId ? {} : { tenantId }), status: "NEW" } }),
      prisma.defenseRequest.count({ where: { ...(!tenantId ? {} : { tenantId }), status: "PENDING" } })
    ]);

    // 2. Monthly Distribution (Last 6 Months)
    const monthlyDistribution = [];
    for (let i = 5; i >= 0; i--) {
      const date = subMonths(new Date(), i);
      const start = startOfMonth(date);
      const end = endOfMonth(date);
      
      const discCount = await prisma.disciplineRecord.count({
        where: { ...where, incidentDate: { gte: start, lte: end } }
      });
      const rewCount = await prisma.rewardRecord.count({
        where: { ...where, date: { gte: start, lte: end } }
      });

      monthlyDistribution.push({
        month: format(date, 'MMM yyyy', { locale: tr }),
        Disiplin: discCount,
        Ödül: rewCount
      });
    }

    // 3. Recent Actions (Combine and sort last 5)
    // Fetch 5 of each, combine, sort, and take top 5
    const recentDisc = await prisma.disciplineRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        employee: { select: { firstName: true, lastName: true, photoUrl: true } },
        category: { select: { name: true } },
        tenant: { select: { name: true } }
      }
    });

    const recentRew = await prisma.rewardRecord.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        employee: { select: { firstName: true, lastName: true, photoUrl: true } },
        category: { select: { name: true } },
        tenant: { select: { name: true } }
      }
    });

    const recentWhistle = await prisma.whistleblowingTicket.findMany({
      where: !tenantId ? {} : { tenantId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: {
        tenant: { select: { name: true } }
      }
    });

    const combinedActions = [
      ...recentDisc.map(d => ({
        id: d.id,
        type: 'discipline',
        title: d.category.name,
        person: `${d.employee.firstName} ${d.employee.lastName}`,
        photoUrl: d.employee.photoUrl,
        date: d.createdAt,
        tenantName: d.tenant.name
      })),
      ...recentRew.map(r => ({
        id: r.id,
        type: 'reward',
        title: r.category.name,
        person: `${r.employee.firstName} ${r.employee.lastName}`,
        photoUrl: r.employee.photoUrl,
        date: r.createdAt,
        tenantName: r.tenant.name
      })),
      ...recentWhistle.map(w => ({
        id: w.id,
        type: 'whistleblowing',
        title: 'Yeni İhbar',
        person: w.isAnonymous ? 'Anonim' : 'Personel',
        photoUrl: null,
        date: w.createdAt,
        tenantName: w.tenant.name
      }))
    ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5);

    return NextResponse.json({
      kpis: {
        totalDiscipline,
        totalReward,
        newWhistleblowing,
        pendingDefense
      },
      monthlyDistribution,
      recentActions: combinedActions
    });
  } catch (error: any) {
    console.error("Stats API error:", error);
    return NextResponse.json({ error: "Sistem hatası" }, { status: 500 });
  }
}
