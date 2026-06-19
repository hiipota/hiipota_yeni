import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SETTINGS_AREA_LABELS } from "@/lib/settings-audit-labels";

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

  const sp = req.nextUrl.searchParams;
  const limit = Math.min(parseInt(sp.get("limit") || "20", 10), 100);
  const tenantIdParam = sp.get("tenantId");
  const area = sp.get("area");
  const userId = sp.get("userId");
  const q = sp.get("q")?.trim();
  const dateFrom = sp.get("dateFrom");
  const dateTo = sp.get("dateTo");

  const where: {
    action: string;
    tenantId?: string;
    module?: string;
    userId?: string;
    details?: { contains: string };
    createdAt?: { gte?: Date; lte?: Date };
  } = { action: "SETTINGS_CHANGE" };

  if (isSuperAdmin && tenantIdParam) {
    where.tenantId = tenantIdParam;
  } else if (!isSuperAdmin && session.user.tenantId) {
    where.tenantId = session.user.tenantId;
  }

  if (area) where.module = area;
  if (userId) where.userId = userId;
  if (q) where.details = { contains: q };

  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) where.createdAt.gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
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

  const actorWhere: {
    action: string;
    tenantId?: string;
    userId: { not: null };
  } = { action: "SETTINGS_CHANGE", userId: { not: null } };

  if (where.tenantId) actorWhere.tenantId = where.tenantId;

  const recentActors = await prisma.systemAuditLog.findMany({
    where: actorWhere,
    distinct: ["userId"],
    orderBy: { createdAt: "desc" },
    take: 30,
    select: { userId: true },
  });

  const actorIds = recentActors.map((a) => a.userId).filter(Boolean) as string[];
  const actorUsers =
    actorIds.length > 0
      ? await prisma.user.findMany({
          where: { id: { in: actorIds } },
          select: { id: true, firstName: true, lastName: true, email: true },
        })
      : [];

  return NextResponse.json({
    logs: logs.map((log) => ({
      id: log.id,
      area: log.module,
      details: log.details,
      createdAt: log.createdAt,
      tenantName: log.tenant?.name,
      user: log.userId ? userMap[log.userId] : null,
    })),
    filters: {
      areas: Object.entries(SETTINGS_AREA_LABELS).map(([id, label]) => ({ id, label })),
      actors: actorUsers.map((u) => ({
        id: u.id,
        name:
          `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email || u.id,
      })),
    },
  });
}
