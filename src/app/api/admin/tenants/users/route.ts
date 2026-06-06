import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erisim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const tenantId = (session.user as any).tenantId;

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN";
    if (!isAuthorized) {
      return NextResponse.json({ error: "Yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rawTenantId = searchParams.get("tenantId");
    const effectiveTenantId = userRole === "SUPER_ADMIN" ? (rawTenantId || tenantId) : tenantId;

    if (!effectiveTenantId) {
      return NextResponse.json({ users: [] });
    }

    const users = await prisma.user.findMany({
      where: {
        tenantId: effectiveTenantId,
        NOT: {
          role: "SUPER_ADMIN"
        }
      },
      include: {
        employee: true
      }
    });

    const mappedUsers = users.map((u) => ({
      userId: u.id,
      firstName: u.firstName || "",
      lastName: u.lastName || "",
      email: u.email || "",
      username: u.username || "",
      status: u.employee ? u.employee.employmentStatus : "ACTIVE"
    }));

    return NextResponse.json({ users: mappedUsers });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatasi" }, { status: 500 });
  }
}
