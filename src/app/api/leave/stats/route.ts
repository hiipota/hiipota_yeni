import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTenantId, isSuperAdmin as checkSuperAdmin } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz eriÅŸim" }, { status: 401 });

    const role = session.user.role;
    const isSuperAdmin = checkSuperAdmin(session);
    const tenantId = resolveTenantId(session, req);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Pending Approvals + DETAILS
    let pendingCount = 0;
    let pendingDetails: any[] = [];
    
    const pendingWhere: any = { status: "PENDING" };
    if (!isSuperAdmin) pendingWhere.tenantId = tenantId;

    pendingCount = await prisma.leaveApproval.count({ where: pendingWhere });
    const pendingList = await prisma.leaveApproval.findMany({
      where: pendingWhere,
      include: {
        approver: { select: { firstName: true, lastName: true } },
        leaveRequest: {
          include: {
            employee: { select: { firstName: true, lastName: true } },
            tenant: { select: { name: true } },
            leaveType: { select: { name: true } }
          }
        }
      },
      take: 200,
      orderBy: { createdAt: 'desc' }
    });

    pendingDetails = pendingList.map(p => ({
      id: p.leaveRequest.id,
      employeeName: `${p.leaveRequest.employee.firstName} ${p.leaveRequest.employee.lastName}`,
      company: p.leaveRequest.tenant.name,
      leaveType: p.leaveRequest.leaveType.name,
      days: p.leaveRequest.workingDays,
      startDate: p.leaveRequest.startDate,
      currentApprover: `${p.approver.firstName} ${p.approver.lastName}`
    }));

    // 2. Today On Leave + DETAILS
    const onLeaveWhere: any = {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today }
    };
    if (!isSuperAdmin) onLeaveWhere.tenantId = tenantId;

    const onLeaveToday = await prisma.leaveRequest.count({ where: onLeaveWhere });
    const onLeaveList = await prisma.leaveRequest.findMany({
      where: onLeaveWhere,
      include: {
        employee: { select: { firstName: true, lastName: true } },
        tenant: { select: { name: true } },
        leaveType: { select: { name: true } }
      },
      take: 200
    });

    const onLeaveDetails = onLeaveList.map(l => ({
      id: l.id,
      employeeName: `${l.employee.firstName} ${l.employee.lastName}`,
      company: l.tenant.name,
      leaveType: l.leaveType.name,
      endDate: l.endDate
    }));

    // 3. Balances + DETAILS
    const balanceWhere: any = { leaveTypeCode: "ANNUAL_PAID", year: today.getFullYear() };
    if (!isSuperAdmin) balanceWhere.tenantId = tenantId;

    const topBalances = await prisma.leaveBalance.findMany({
      where: balanceWhere,
      include: {
        employee: { select: { firstName: true, lastName: true } },
        tenant: { select: { name: true } }
      },
      orderBy: { entitledDays: 'desc' },
      take: 200
    });

    const balanceDetails = topBalances.map(b => ({
      id: b.id,
      employeeName: `${b.employee.firstName} ${b.employee.lastName}`,
      company: b.tenant.name,
      remaining: b.entitledDays + b.carriedOverDays - b.usedDays - b.pendingDays,
      total: b.entitledDays
    }));

    // 4. Company Based Pending (For Super Admin Box)
    let pendingByCompany: any[] = [];
    if (isSuperAdmin) {
      const groups = (await prisma.leaveApproval.groupBy({
        by: ['tenantId'],
        where: { status: 'PENDING' },
        _count: { tenantId: true },
        orderBy: {
          _count: {
            tenantId: 'desc'
          }
        },
        take: 5
      } as any)) as any[];

      const tenantIds = groups.map((g: any) => g.tenantId).filter(Boolean);
      const tenantsList = await prisma.tenant.findMany({
        where: { id: { in: tenantIds } },
        select: { id: true, name: true }
      });

      pendingByCompany = groups.map((g: any) => ({
        name: tenantsList.find((t: any) => t.id === g.tenantId)?.name || 'Bilinmeyen',
        count: g._count?.tenantId || 0
      }));
    }

    return NextResponse.json({
      pendingApprovals: pendingCount,
      pendingDetails,
      onLeaveToday,
      onLeaveDetails,
      balanceDetails,
      pendingApprovalsByCompany: pendingByCompany,
      avgRemaining: 15, // placeholder
      isApprover: true,
      isManager: true
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Hata" }, { status: 500 });
  }
}

