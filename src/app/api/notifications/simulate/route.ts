import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

  if (session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  // 1. Bir İzin Talebi Bildirimi (Actionable)
  await (prisma.notification as any).create({
    data: {
      userId: session.user.id,
      title: "Yeni İzin Talebi Onayı",
      content: "Ahmet Yılmaz, 12-15 Mayıs tarihleri arasında Yıllık İzin talebinde bulundu. Onayınız bekleniyor.",
      type: "ACTION",
      hasAction: true,
      category: "LEAVE",
      targetId: "simulated-leave-123",
    }
  });

  // 2. Bir Masraf Talebi Bildirimi (Actionable)
  await (prisma.notification as any).create({
    data: {
      userId: session.user.id,
      title: "Masraf Talebi: Müşteri Yemeği",
      content: "Ayşe Demir, ₺1,250.00 tutarında bir yemek masrafı girişi yaptı. Makbuz ekte sunulmuştur.",
      type: "ACTION",
      hasAction: true,
      category: "EXPENSE",
      targetId: "simulated-expense-456",
    }
  });

  // 3. Normal Bir Bildirim
  await prisma.notification.create({
    data: {
      userId: session.user.id,
      title: "Maaş Bordroları Hazır",
      content: "Nisan 2026 dönemi maaş bordrolarınız sisteme yüklenmiştir. Profilinizden kontrol edebilirsiniz.",
      type: "SUCCESS",
      link: "/panel/profile",
    }
  });

  return NextResponse.json({ success: true, message: "Simülasyon bildirimleri oluşturuldu. Lütfen bildirim merkezini kontrol edin." });
}
