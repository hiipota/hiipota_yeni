import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/admin/permissions-matrix
 * Tüm kullanıcıların yetki matrisini döndürür.
 * SuperAdmin: Tüm şirketler veya belirli bir şirket (tenantId query param)
 * CompanyAdmin: Sadece kendi şirketi
 * Employee: Sadece kendi yetkileri
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const role = (session.user as any).role;
  const userTenantId = (session.user as any).tenantId;
  const filterTenantId = req.nextUrl.searchParams.get("tenantId");
  const searchQuery = req.nextUrl.searchParams.get("search") || "";

  try {
    // Build where clause based on role
    let whereClause: any = {};

    if (role === "SUPER_ADMIN") {
      if (filterTenantId && filterTenantId !== "all") {
        whereClause.tenantId = filterTenantId;
      }
    } else if (role === "COMPANY_ADMIN") {
      whereClause.tenantId = userTenantId;
    } else {
      // Regular employee - only their own data
      whereClause.id = session.user.id;
    }

    // Search filter
    if (searchQuery) {
      whereClause.OR = [
        { firstName: { contains: searchQuery } },
        { lastName: { contains: searchQuery } },
        { email: { contains: searchQuery } },
        { username: { contains: searchQuery } },
      ];
    }

    const users = await (prisma.user as any).findMany({
      where: whereClause,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        permissions: true,
        tenantId: true,
        photoUrl: true,
        tenant: {
          select: {
            id: true,
            name: true,
            logoUrl: true,
          }
        },
        employee: {
          select: {
            id: true,
            title: true,
            department: true,
          }
        }
      },
      orderBy: [
        { tenant: { name: "asc" } },
        { firstName: "asc" }
      ]
    });

    // Get tenants list for SuperAdmin dropdown
    let tenants: any[] = [];
    if (role === "SUPER_ADMIN") {
      tenants = await prisma.tenant.findMany({
        select: { id: true, name: true, logoUrl: true },
        orderBy: { name: "asc" }
      });
    } else if (role === "COMPANY_ADMIN") {
      const t = await prisma.tenant.findUnique({
        where: { id: userTenantId },
        select: { id: true, name: true, logoUrl: true }
      });
      if (t) tenants = [t];
    }

    // Parse permissions for each user
    const enrichedUsers = users.map((u: any) => {
      let perms: string[] = [];
      try { perms = JSON.parse(u.permissions || "[]"); } catch { perms = []; }
      return {
        ...u,
        parsedPermissions: perms,
        tenantName: u.tenant?.name || "—",
      };
    });

    return NextResponse.json({
      users: enrichedUsers,
      tenants,
      currentUserRole: role,
      canManage: role === "SUPER_ADMIN" || role === "COMPANY_ADMIN"
    });
  } catch (error: any) {
    console.error("Permissions matrix error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * PUT /api/admin/permissions-matrix
 * Kullanıcı yetkilerini günceller
 */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const role = (session.user as any).role;
  if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Yetki atama izniniz yok" }, { status: 403 });
  }

  try {
    const { userId, permissions, role: targetRole } = await req.json();

    if (!userId || !Array.isArray(permissions)) {
      return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }

    // CompanyAdmin can only modify users in their own tenant
    if (role === "COMPANY_ADMIN") {
      const targetUser = await (prisma.user as any).findUnique({
        where: { id: userId },
        select: { tenantId: true }
      });
      if (!targetUser || targetUser.tenantId !== (session.user as any).tenantId) {
        return NextResponse.json({ error: "Bu kullanıcıyı değiştirme yetkiniz yok" }, { status: 403 });
      }
    }

    const updated = await (prisma.user as any).update({
      where: { id: userId },
      data: { 
        permissions: JSON.stringify(permissions),
        role: targetRole || undefined
      }
    });

    // Create notification
    try {
      await (prisma as any).notification.create({
        data: {
          userId,
          title: "Yetki Değişikliği",
          content: "Sistem yetkileriniz yönetici tarafından güncellendi.",
          type: "WARNING"
        }
      });
    } catch (e) {}

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
