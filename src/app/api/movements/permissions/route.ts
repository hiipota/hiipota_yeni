import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (!["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  }

  const { userId, role } = await req.json();

  if (!userId || !role) {
    return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
  }

  if (!["USER", "HR_ADMIN", "COMPANY_ADMIN"].includes(role)) {
    return NextResponse.json({ error: "Geçersiz rol" }, { status: 400 });
  }

  const targetUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!targetUser) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  if (targetUser.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "Super Admin rolü değiştirilemez" }, { status: 403 });
  }

  if (session.user.role === "COMPANY_ADMIN" && targetUser.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Sadece kendi şirketinizdeki kullanıcıları düzenleyebilirsiniz" }, { status: 403 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { role }
  });

  return NextResponse.json({ success: true });
}
