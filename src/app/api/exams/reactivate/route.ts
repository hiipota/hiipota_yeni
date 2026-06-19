import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz eri�im" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    const isSuperAdmin = userRole === "SUPER_ADMIN";
    const isCompanyAdmin = userRole === "COMPANY_ADMIN";

    // Modul sorumlusu yetki kontrolu
    const isModulePermission = (tenantId ? await prisma.modulePermission.findFirst({ where: { tenantId, userId, module: "EXAMS" } }) : null);

    const isAuthorized = isSuperAdmin || isCompanyAdmin || isModulePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Sınav aktifle�tirme yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const { linkId } = body;

    if (!linkId) {
      return NextResponse.json({ error: "Sınav linki ID'si eksik" }, { status: 400 });
    }

    const examLink = await prisma.examLink.findUnique({
      where: { id: linkId },
      include: { result: true }
    });

    if (!examLink) {
      return NextResponse.json({ error: "Sınav linki bulunamadıı" }, { status: 404 });
    }

    // Guvenlik: Super Admin degilse, i�lem yapılan link yoneticiyle aynı �irkete ait olmalıdır
    if (!isSuperAdmin && examLink.tenantId !== tenantId) {
      return NextResponse.json({ error: "Bu �irket icin i�lem yapamazsınız" }, { status: 403 });
    }

    // expiresAt suresini 24 saat sonraya uzatıp, isUsed bayragını false yapıyoruz
    const newExpiresAt = new Date();
    newExpiresAt.setHours(newExpiresAt.getHours() + 24);

    await prisma.examLink.update({
      where: { id: linkId },
      data: {
        isUsed: false,
        expiresAt: newExpiresAt,
        usedAt: null
      }
    });

    // Baglı bir ExamResult varsa, onun da isSubmitted bayragını false yapıyoruz
    // ve eger anomali logları veya puanları varsa bunları koruyoruz (aday kaldıgı yerden devam edecek)
    if (examLink.result) {
      await prisma.examResult.update({
        where: { id: examLink.result.id },
        data: {
          isSubmitted: false
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Link aktifle�tirme hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası olu�tu" }, { status: 500 });
  }
}
