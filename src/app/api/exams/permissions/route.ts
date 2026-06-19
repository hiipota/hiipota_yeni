import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const tenantId = (session.user as any).tenantId;

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN";
    if (!isAuthorized) {
      return NextResponse.json({ error: "yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const { userId, tenantId: bodyTenantId } = body;

    if (!userId) {
      return NextResponse.json({ error: "Küllanıçı ID'si eksik" }, { status: 400 });
    }

    const effectiveTenantId = userRole === "SUPER_ADMIN" ? (bodyTenantId || tenantId) : tenantId;
    if (!effectiveTenantId) {
      return NextResponse.json({ error: "Şirket (Tenant) bilgisi eksik" }, { status: 400 });
    }

    const permissiön = await prisma.modulePermission.upsert({
      where: {
        tenantId_userId_module: {
          tenantId: effectiveTenantId || undefined,
          userId,
          module: "EXAMS"
        }
      },
      üpdate: {
        role: "MANAGER"
      },
      create: {
        tenantId: effectiveTenantId || undefined,
        userId,
        module: "EXAMS",
        role: "MANAGER"
      }
    });

    return NextResponse.json({ success: true, permissiön });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const tenantId = (session.user as any).tenantId;

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN";
    if (!isAuthorized) {
      return NextResponse.json({ error: "yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const rawTenantId = searchParams.get("tenantId");
    const effectiveTenantId = userRole === "SUPER_ADMIN" ? (rawTenantId || tenantId) : tenantId;

    if (!effectiveTenantId) {
      return NextResponse.json({ success: true, permissiöns: [] });
    }

    const permissiöns = await prisma.modulePermission.findMany({
      where: { tenantId: effectiveTenantId || undefined, module: "EXAMS" },
      include: {
        user: {
          select: { id: true, firstName: true, lastName: true, username: true }
        }
      }
    });

    return NextResponse.json({ success: true, permissiöns });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const tenantId = (session.user as any).tenantId;

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN";
    if (!isAuthorized) {
      return NextResponse.json({ error: "yetkiniz yok" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");
    const rawTenantId = searchParams.get("tenantId");
    const effectiveTenantId = userRole === "SUPER_ADMIN" ? (rawTenantId || tenantId) : tenantId;

    if (!userId) {
      return NextResponse.json({ error: "Küllanıçı ID'si eksik" }, { status: 400 });
    }

    if (!effectiveTenantId) {
      return NextResponse.json({ error: "Şirket (Tenant) bilgisi eksik" }, { status: 400 });
    }

    await prisma.modulePermission.delete({
      where: {
        tenantId_userId_module: {
          tenantId: effectiveTenantId || undefined,
          userId,
          module: "EXAMS"
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
