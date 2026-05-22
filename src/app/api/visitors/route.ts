import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "20");
  const skip = (page - 1) * limit;

  try {
    const [visitors, total] = await Promise.all([
      prisma.visitor.findMany({
        where: { tenantId },
        orderBy: { checkIn: "desc" },
        skip,
        take: limit,
      }),
      prisma.visitor.count({ where: { tenantId } })
    ]);

    return NextResponse.json({
      data: visitors,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error("Visitors GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const body = await req.json();

  try {
    // 1. Blacklist Kontrolü
    const blacklisted = await prisma.visitorBlacklist.findFirst({
      where: {
        tenantId,
        OR: [
          { fullName: { equals: body.fullName } },
          { idNumber: body.idNumber ? { equals: body.idNumber } : undefined },
          { phone: body.phone ? { equals: body.phone } : undefined }
        ].filter(Boolean) as any
      }
    });

    if (blacklisted) {
      return NextResponse.json({ 
        error: "GÜVENLİK UYARISI: Bu kişi kara listededir!", 
        reason: blacklisted.reason,
        isBlacklisted: true 
      }, { status: 403 });
    }

    // 2. Ziyaretçi Kaydı
    const visitor = await prisma.visitor.create({
      data: {
        tenantId,
        fullName: body.fullName,
        idNumber: body.idNumber,
        phone: body.phone,
        company: body.company,
        purpose: body.purpose,
        photoUrl: body.photoUrl,
        hostIdsJson: JSON.stringify(body.hostIds || []),
        targetDepartment: body.targetDepartment,
        visitorCount: body.visitorCount || 1,
        groupMembersJson: JSON.stringify(body.groupMembers || []),
        customData: JSON.stringify(body.customData || {}),
        status: "INSIDE",
        kvkkAccepted: body.kvkkConsent || false,
        checkIn: new Date(),
        appointmentId: body.appointmentId
      }
    });

    // 3. Ev Sahibi Bildirimleri
    const hostIds = body.hostIds || [];
    if (hostIds.length > 0) {
      const notifications = hostIds.map((hostId: string) => ({
        tenantId,
        userId: hostId, // Burada hostId'nin aslında User ID olduğunu varsayıyoruz (Employee ile User senkronize ise)
        // Eğer hostId Employee ID ise önce User ID'sini bulmalıyız.
        title: "🔔 Yeni Ziyaretçi Geldi",
        content: `${body.fullName} (${body.company || "Bireysel"}) şu an resepsiyonda sizi bekliyor.`,
        type: "INFO",
        category: "VISITOR",
        targetId: visitor.id
      }));

      // HostId'lerin User ID olduğunu doğrulamak için Employee üzerinden User çekelim
      const hosts = await prisma.employee.findMany({
        where: { id: { in: hostIds } },
        select: { userId: true }
      });
      
      const userNotifications = hosts
        .filter(h => h.userId)
        .map(h => ({
          tenantId,
          userId: h.userId!,
          title: "🔔 Ziyaretçiniz Geldi",
          content: `${body.fullName} (${body.company || "Bireysel"}) sizi bekliyor.`,
          type: "INFO",
          category: "VISITOR",
          targetId: visitor.id
        }));

      if (userNotifications.length > 0) {
        await prisma.notification.createMany({ data: userNotifications });
      }
    }

    // 4. AI Entegrasyonu (Opsiyonel)
    const globalSettings = await prisma.globalSetting.findUnique({ where: { id: "current" } });
    if (globalSettings?.globalAiEnabled) {
      // AI ile hoşgeldin mesajı veya risk analizi yapılabilir
      // Şimdilik sadece logluyoruz veya customData'ya ekliyoruz
    }

    return NextResponse.json(visitor);
  } catch (error) {
    console.error("Visitor POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
