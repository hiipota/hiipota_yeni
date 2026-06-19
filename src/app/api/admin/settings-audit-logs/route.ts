import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/admin/settings-audit-logs */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const role = session.user.role;
  const isSuperAdmin = role === "SUPER_ADMIN";
  const isAdmin = isSuperAdmin || role === "COMPANY_ADMIN" || role === "HR_ADMIN";

  if (!isAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const limit = Math.min(
    parseInt(req.nextUrl.searchParams.get("limit") || "20", 10),
    100
  );
  const tenantIdParam = req.nextUrl.searchParams.get("tenantId");

  const where: {
    action: string;
    tenantId?: string;
  } = { action: "SETTINGS_CHANGE" };

  if (isSuperAdmin && tenantIdParam) {
    where.tenantId = tenantIdParam;
  } else if (!isSuperAdmin && session.user.tenantId) {
    where.tenantId = session.user.tenantId;
  }

  const logs = await prisma.systemAuditLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      tenant: { select: { name: true } },
    },
  });

  const userIds = Array.from(
    new Set(logs.map((l) => l.userId).filter(Boolean) as string[])
  );
  const users =
    userIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, firstName: true, lastName: true, email: true },
        })
      : [];

  const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

  return NextResponse.json({
    logs: logs.map((log) => ({
      id: log.id,
      area: log.module,
      details: log.details,
      createdAt: log.createdAt,
      tenantName: log.tenant?.name,
      user: log.userId ? userMap[log.userId] : null,
    })),
  });
}
