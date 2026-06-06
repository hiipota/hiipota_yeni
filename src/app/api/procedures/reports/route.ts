import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userRole = session.user.role;
    const isManager = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN" || ((session.user as any).isAlsoEmployee);

    if (!isAuthorized(userRole)) {
      return NextResponse.json({ error: "Raporları görme yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = req.nextUrl;
    const tenantId = userRole === "SUPER_ADMIN" ? (searchParams.get("tenantId") || session.user.tenantId) : session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi eksik" }, { status: 400 });
    }

    const categoryId = searchParams.get("categoryId");
    const department = searchParams.get("department");

    // Build filter
    const where: any = { tenantId };
    if (categoryId) where.categoryId = categoryId;
    if (department) where.department = department;

    // Fetch all procedures for this tenant
    const procedures = await prisma.procedure.findMany({
      where,
      include: {
        category: true,
        author: {
          select: { username: true, firstName: true, lastName: true }
        },
        reads: {
          include: {
            user: {
              select: { username: true, firstName: true, lastName: true }
            }
          }
        },
        permissions: true,
      }
    });

    // 1. Most viewed procedures
    const mostViewed = [...procedures]
      .map(p => ({
        id: p.id,
        title: p.title,
        status: p.status,
        department: p.department,
        category: p.category.name,
        viewsCount: p.reads.length,
        confirmedCount: p.reads.filter(r => r.isConfirmed).length
      }))
      .sort((a, b) => b.viewsCount - a.viewsCount)
      .slice(0, 10);

    // 2. Least read/Unread procedures (published ones with low views)
    const leastRead = [...procedures]
      .filter(p => p.status === "PUBLISHED" || p.status === "REVISED")
      .map(p => ({
        id: p.id,
        title: p.title,
        status: p.status,
        department: p.department,
        category: p.category.name,
        viewsCount: p.reads.length,
        confirmedCount: p.reads.filter(r => r.isConfirmed).length
      }))
      .sort((a, b) => a.viewsCount - b.viewsCount)
      .slice(0, 10);

    // 3. Recently revised
    const recentlyRevised = [...procedures]
      .filter(p => p.status === "REVISED" || p.version > 1)
      .map(p => ({
        id: p.id,
        title: p.title,
        version: p.version,
        updatedAt: p.updatedAt,
        author: p.author.firstName + " " + p.author.lastName
      }))
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, 10);

    // 4. Expiring soon
    const now = new Date();
    const expiringSoon = [...procedures]
      .filter(p => p.expiresAt && p.expiresAt > now && (p.status === "PUBLISHED" || p.status === "REVISED"))
      .map(p => ({
        id: p.id,
        title: p.title,
        expiresAt: p.expiresAt,
        daysLeft: Math.ceil((p.expiresAt!.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      }))
      .sort((a, b) => (a.expiresAt?.getTime() || 0) - (b.expiresAt?.getTime() || 0))
      .slice(0, 10);

    // 5. Expired or unpublished
    const archived = [...procedures]
      .filter(p => p.status === "ARCHIVED" || p.status === "UNPUBLISHED" || (p.expiresAt && p.expiresAt <= now))
      .map(p => ({
        id: p.id,
        title: p.title,
        status: p.status,
        expiresAt: p.expiresAt,
        updatedAt: p.updatedAt
      }));

    // 6. User read list with stats
    // Fetch all users in tenant to calculate ratio
    const tenantUsers = await prisma.user.findMany({
      where: { tenantId, role: { not: "SUPER_ADMIN" } },
      include: { employee: true }
    });

    const readStatusSummary = [];
    for (const p of procedures.filter(p => p.status === "PUBLISHED" || p.status === "REVISED")) {
      // Calculate eligible users based on permissions
      const eligibleUsers = tenantUsers.filter(u => {
        if (p.permissions.length === 0) return true;
        for (const perm of p.permissions) {
          if (perm.type === "USER" && perm.targetId === u.id) return true;
          if (u.employee) {
            if (perm.type === "DEPARTMENT" && u.employee.department && perm.targetId.toLowerCase() === u.employee.department.toLowerCase()) return true;
            if (perm.type === "ROLE" && u.employee.title && perm.targetId.toLowerCase() === u.employee.title.toLowerCase()) return true;
          }
          if (perm.type === "ROLE" && perm.targetId.toLowerCase() === u.role.toLowerCase()) return true;
        }
        return false;
      });

      const readRecords = p.reads;
      const readUserIds = readRecords.filter(r => r.isConfirmed).map(r => r.userId);
      const readUsers = eligibleUsers.filter(u => readUserIds.includes(u.id)).map(u => ({
        id: u.id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username,
        email: u.email,
        department: u.employee?.department || 'Belirtilmedi'
      }));

      const unreadUsers = eligibleUsers.filter(u => !readUserIds.includes(u.id)).map(u => ({
        id: u.id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.username,
        email: u.email,
        department: u.employee?.department || 'Belirtilmedi'
      }));

      const ratio = eligibleUsers.length > 0 ? (readUsers.length / eligibleUsers.length) * 100 : 100;

      readStatusSummary.push({
        id: p.id,
        title: p.title,
        department: p.department,
        ratio: Math.round(ratio),
        readCount: readUsers.length,
        totalCount: eligibleUsers.length,
        readUsers,
        unreadUsers
      });
    }

    return NextResponse.json({
      mostViewed,
      leastRead,
      recentlyRevised,
      expiringSoon,
      archived,
      readStatusSummary
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function isAuthorized(role: string) {
  return role === "SUPER_ADMIN" || role === "COMPANY_ADMIN" || role === "HR_ADMIN";
}
