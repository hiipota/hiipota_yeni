import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";

/** GET /api/admin/users/[id]/permissions */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN" && session?.user?.role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const user = await (prisma.user as any).findUnique({
    where: { id: params.id },
    select: { id: true, role: true, permissions: true, firstName: true, lastName: true }
  });

  if (!user) return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });

  let perms: string[] = [];
  try { perms = JSON.parse(user.permissions || "[]"); } catch { perms = []; }

  return NextResponse.json({ user, permissions: perms });
}

/** PUT /api/admin/users/[id]/permissions */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN" && session?.user?.role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { permissions, role } = await req.json();

    const updated = await (prisma.user as any).update({
      where: { id: params.id },
      data: { 
        permissions: JSON.stringify(permissions),
        role: role || undefined
      }
    });

    await logSystem({
      tenantId: updated.tenantId || "system",
      userId: session.user.id,
      type: "AUDIT",
      level: "DETAILED",
      data: { action: "UPDATE_USER_PERMISSIONS", targetUserId: params.id, permissions, role }
    });

    // Create notification for the user
    await (prisma as any).notification.create({
      data: {
        userId: params.id,
        title: "Yetki Değişikliği",
        content: "Sistem yetkileriniz yönetici tarafından güncellendi. Bazı menülerde değişiklik olabilir.",
        type: "WARNING"
      }
    });

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
