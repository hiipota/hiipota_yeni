import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/admin/locked-users - Kilitli kullanıcıları listele */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const now = new Date();

  if (isSuperAdmin) {
    const users = await prisma.user.findMany({
      where: { lockedUntil: { gt: now } },
      include: { tenant: { select: { name: true, id: true } } },
      orderBy: { lockedUntil: "desc" },
    });
    return NextResponse.json({
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        lockedUntil: u.lockedUntil,
        failedAttempts: u.failedLoginAttempts,
        tenantName: u.tenant?.name ?? "Süper Admin",
        tenantId: u.tenant?.id ?? null,
      })),
    });
  }

  // Şirket admin - sadece kendi şirketi
  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ users: [] });

  const users = await prisma.user.findMany({
    where: { tenantId, lockedUntil: { gt: now } },
    orderBy: { lockedUntil: "desc" },
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      username: u.username,
      email: u.email,
      role: u.role,
      lockedUntil: u.lockedUntil,
      failedAttempts: u.failedLoginAttempts,
    })),
  });
}

/** POST /api/admin/locked-users - Kilidi kaldır */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: "Kullanıcı ID gerekli" }, { status: 400 });

  // Şirket admin sadece kendi şirketindeki kullanıcıyı açabilir
  if (isCompanyAdmin) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user?.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Bu kullanıcı için yetkiniz yok" }, { status: 403 });
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: { lockedUntil: null, failedLoginAttempts: 0 },
  });

  return NextResponse.json({ success: true });
}
