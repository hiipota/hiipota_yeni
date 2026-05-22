import { NextResponse } from "next/server";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;

export async function GET(req: Request) {
  // Bu uç nokta normalde bir cron job tarafından çağrılır.
  // Güvenlik için bir secret key eklenebilir.
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");

  // Simülasyon için secret kontrolünü opsiyonel bırakıyoruz
  
  try {
    const now = new Date();
    
    // 1. Kademeli Hatırlatma Mantığı (Escalation)
    const periods = await prisma.evalPeriod.findMany({ where: { status: "ACTIVE" } });
    
    for (const period of periods) {
      const daysPassed = Math.floor((now.getTime() - period.startDate.getTime()) / (1000 * 60 * 60 * 24));
      const totalDays = Math.floor((period.endDate.getTime() - period.startDate.getTime()) / (1000 * 60 * 60 * 24));
      const daysLeft = Math.floor((period.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      // Bekleyen katılımcıları bul
      const pendingParticipants = await prisma.evalParticipant.findMany({
        where: { periodId: period.id, status: "PENDING" },
        include: { evaluator: true }
      });

      for (const p of pendingParticipants) {
        let shouldNotify = false;
        let subject = "Hatırlatma";
        let body = "Değerlendirmenizi tamamlamayı unutmayın.";

        if (daysPassed === 4) {
          shouldNotify = true;
          subject = "Nazik Hatırlatma: 360° Değerlendirme";
          body = `Sayın ${p.evaluator?.firstName}, değerlendirme süreci devam ediyor. Vaktiniz olduğunda formu doldurmanızı rica ederiz.`;
        } else if (daysPassed === 7) {
          shouldNotify = true;
          subject = "ACİL: Değerlendirme Bekleniyor";
          body = "Değerlendirme süresi yarılandı. Lütfen en kısa sürede katılım sağlayın.";
        } else if (daysPassed >= 10 && daysLeft > 0) {
          shouldNotify = true;
          subject = "GÜNLÜK UYARI: Kritik Değerlendirme";
          body = "Süre dolmak üzere. Bu bildirim aynı zamanda İK birimine de iletilmiştir.";
          // İK'ya CC simülasyonu
          console.log(`[HR CC] Notification sent for ${p.evaluator?.firstName}`);
        } else if (daysLeft === 0) {
          shouldNotify = true;
          subject = "SON GÜN: Değerlendirme Kapanıyor";
          body = "Bugün son gün! Lütfen formu şimdi doldurun (Günde 2 kez hatırlatılır).";
        }

        if (shouldNotify) {
          await prisma.evalNotificationQueue.create({
            data: {
              tenantId: period.tenantId,
              channel: "PORTAL",
              recipientId: p.evaluatorId,
              subject,
              body,
              status: "PENDING",
              scheduledAt: now
            }
          });
        }
      }
    }

    // 2. Kuyruktaki işleri işle (Önceki mantık)
    const pendingJobs = await prisma.evalNotificationQueue.findMany({
      where: {
        status: "PENDING",
        scheduledAt: { lte: now }
      },
      take: 10 // Her seferinde 10 iş işle
    });

    const results = [];

    for (const job of pendingJobs) {
      try {
        // 2. Bildirim tipine göre "Gönderim" simülasyonu
        console.log(`[SIMULATION] Sending ${job.channel} to ${job.recipientId || job.externalEmail}: ${job.subject}`);
        
        // Portal bildirimi ise PortalNotification tablosuna ekle
        if (job.channel === "PORTAL" && job.recipientId) {
          await prisma.evalPortalNotification.create({
            data: {
              tenantId: job.tenantId,
              userId: job.recipientId,
              title: job.subject || "Yeni Bildirim",
              content: job.body,
              link: "/panel/performance/360"
            }
          });
        }

        // 3. İş durumunu güncelle
        await prisma.evalNotificationQueue.update({
          where: { id: job.id },
          data: {
            status: "SENT",
            sentAt: new Date()
          }
        });

        results.push({ id: job.id, status: "SUCCESS" });
      } catch (err: any) {
        await prisma.evalNotificationQueue.update({
          where: { id: job.id },
          data: {
            status: "FAILED",
            error: err.message
          }
        });
        results.push({ id: job.id, status: "FAILED", error: err.message });
      }
    }

    return NextResponse.json({ 
      processed: results.length, 
      details: results,
      message: "Bildirim kuyruğu başarıyla işlendi (Simülasyon Modu)"
    });
  } catch (error) {
    console.error("Cron Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
