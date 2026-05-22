import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Günlük limitli ve gruplanmış e-posta gönderimi
export async function POST(req: NextRequest) {
  // CRON güvenlik kontrolü (örneğin Authorization header veya Vercel CRON secret)
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET || "cron_secret"}`) {
    // Geliştirme ortamında serbest bırakılabilir veya secret eklenebilir
    // return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  // Gönderilmeyi bekleyen tüm mailleri al (sendAfter null veya geçmiş olanlar)
  const pendingEmails = await prisma.emailQueue.findMany({
    where: {
      status: "PENDING",
      OR: [
        { sendAfter: null },
        { sendAfter: { lte: new Date() } }
      ]
    },
    include: {
      tenant: { select: { id: true, settingsJson: true } },
      user: { select: { id: true, email: true, firstName: true } }
    },
    orderBy: { createdAt: "asc" }
  });

  if (pendingEmails.length === 0) {
    return NextResponse.json({ message: "Gönderilecek e-posta yok" });
  }

  // Şirket ve Kullanıcı bazında grupla
  const groupedByUser: Record<string, typeof pendingEmails> = {};
  pendingEmails.forEach(email => {
    const key = email.userId ? `${email.tenantId}_${email.userId}` : `${email.tenantId}_system`;
    if (!groupedByUser[key]) groupedByUser[key] = [];
    groupedByUser[key].push(email);
  });

  const sentEmailIds: string[] = [];

  for (const key in groupedByUser) {
    const userEmails = groupedByUser[key];
    const tenantId = userEmails[0].tenantId;
    const userId = userEmails[0].userId;
    const userEmailAddress = userEmails[0].user?.email || userEmails[0].to;
    const tenantSettingsStr = userEmails[0].tenant.settingsJson;

    let settings = { personelMovements: { daily_email_limit: 50 } };
    try { settings = JSON.parse(tenantSettingsStr || "{}"); } catch (e) {}
    
    const limit = settings.personelMovements?.daily_email_limit || 50;

    // Şirketin bugün gönderdiği mail sayısını kontrol et
    const todaysSentCount = await prisma.emailQueue.count({
      where: {
        tenantId,
        status: "SENT",
        sentAt: { gte: todayStart }
      }
    });

    if (todaysSentCount >= limit) {
      console.log(`Şirket (${tenantId}) günlük e-posta limitini (${limit}) doldurdu. Geri kalanlar yarına devredildi.`);
      continue;
    }

    // Bu kullanıcı için bekleyenleri tek bir mail'de birleştir
    const combinedSubject = `Personel Hareketleri Modülü - Bekleyen ${userEmails.length} İşlem`;
    const combinedContent = userEmails.map(e => `<li>${e.subject}: <br>${e.body}</li>`).join("");
    
    const userName = userEmails[0].user?.firstName || "Yetkili";
    const finalHtml = `
      <h3>Merhaba ${userName},</h3>
      <p>Aşağıdaki personel işlemleri için eyleminiz beklenmektedir:</p>
      <ul>${combinedContent}</ul>
    `;

    // Gerçek bir SMTP entegrasyonu (Nodemailer, Resend vs.) burada olacak
    console.log(`[EMAIL-MOCK] Kime: ${userEmailAddress} Konu: ${combinedSubject}\nİçerik: ${finalHtml}`);

    // Gönderildi olarak işaretle
    const ids = userEmails.map(e => e.id);
    await prisma.emailQueue.updateMany({
      where: { id: { in: ids } },
      data: { status: "SENT", sentAt: new Date() }
    });

    sentEmailIds.push(...ids);
  }

  return NextResponse.json({ success: true, sentCount: sentEmailIds.length });
}
