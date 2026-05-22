import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    // @ts-ignore
    const permissions = await prisma.templatePermission.findMany({
      where: { tenantId: tenantId! },
      include: {
        user: { select: { firstName: true, lastName: true, email: true } }
      }
    });

    return NextResponse.json(permissions);
  } catch (error) {
    console.error("[GET /api/tickets/templates/permissions]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    const { userId, category } = await req.json();

    if (!userId || !category) return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });

    // @ts-ignore
    const permission = await prisma.templatePermission.upsert({
      where: {
        tenantId_userId_category: {
          tenantId: tenantId!,
          userId,
          category
        }
      },
      update: { canManage: true },
      create: {
        tenantId: tenantId!,
        userId,
        category,
        canManage: true
      }
    });

    return NextResponse.json(permission);
  } catch (error) {
    console.error("[POST /api/tickets/templates/permissions]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID gerekli" }, { status: 400 });

    // @ts-ignore
    await prisma.templatePermission.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/tickets/templates/permissions]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
