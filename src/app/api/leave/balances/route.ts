import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

import { isSuperAdmin as checkSuperAdmin, resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const tenantId = session.user.tenantId;
    const role = session.user.role;
    const isSuperAdmin = checkSuperAdmin(session);
    const requestedTenantId = searchParams.get("tenantId");
    
    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "20");
    const year = parseInt(searchParams.get("year") ?? new Date().getFullYear().toString());

    let where: any = { year };
    if (isSuperAdmin) {
      if (requestedTenantId && requestedTenantId !== "all") where.tenantId = requestedTenantId;
    } else {
      const scope = resolveScopedTenantId(session, requestedTenantId);
      if (!scope.ok) {
        return NextResponse.json({ error: scope.error }, { status: scope.status });
      }
      where.tenantId = scope.tenantId;
    }

    const [balances, total] = await Promise.all([
      prisma.leaveBalance.findMany({
        where,
        include: {
          employee: { select: { firstName: true, lastName: true, department: true } },
          tenant: { select: { name: true } }
        },
        orderBy: { entitledDays: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.leaveBalance.count({ where })
    ]);

    const formatted = balances.map(b => ({
      id: b.id,
      employeeName: `${b.employee.firstName} ${b.employee.lastName}`,
      department: b.employee.department,
      company: b.tenant.name,
      entitled: b.entitledDays,
      totalEntitled: b.entitledDays,
      used: b.usedDays,
      pending: b.pendingDays,
      remaining: b.entitledDays + b.carriedOverDays - b.usedDays - b.pendingDays,
      remainingBalance: b.entitledDays + b.carriedOverDays - b.usedDays - b.pendingDays,
      year: b.year
    }));

    return NextResponse.json({ data: formatted, total, page, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    console.error("[GET /api/leave/balances]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
