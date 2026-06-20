import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { verifyCronAuth } from "@/lib/tenant-auth";
import { processMailSendQueue } from "@/lib/mail-studio/trigger-service";
import { processAllMailReminders } from "@/lib/mail-studio/cron-mail";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    if (!verifyCronAuth(req)) {
      return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
    }

    const mailQueueResult = await processMailSendQueue(50);
    const mailReminders = await processAllMailReminders();

    const pendingEmails = await prisma.emailQueue.findMany({
      where: {
        status: { in: ["PENDING", "FAILED"] },
        attempts: { lt: 3 },
        OR: [{ sendAfter: null }, { sendAfter: { lte: new Date() } }],
      },
      take: 20,
      include: {
        tenant: { select: { smtpSettings: true } },
      },
      orderBy: { createdAt: "asc" },
    });

    if (pendingEmails.length === 0) {
      return NextResponse.json({
        success: true,
        processed: 0,
        mailStudioQueue: mailQueueResult,
        mailReminders,
      });
    }

    let successCount = 0;
    let failCount = 0;

    for (const email of pendingEmails) {
      try {
        const rawSmtp = email.tenant?.smtpSettings;
        let smtpSettings = null;
        if (rawSmtp && typeof rawSmtp === "string") {
          try {
            smtpSettings = JSON.parse(rawSmtp);
          } catch {
            /* ignore */
          }
        }

        const result = await sendMail(email.to, email.subject, email.body, smtpSettings || null);

        if (result.success) {
          await prisma.emailQueue.update({
            where: { id: email.id },
            data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } },
          });
          successCount++;
        } else {
          await prisma.emailQueue.update({
            where: { id: email.id },
            data: {
              status: "FAILED",
              lastError: result.error || "Unknown",
              attempts: { increment: 1 },
            },
          });
          failCount++;
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown";
        await prisma.emailQueue.update({
          where: { id: email.id },
          data: { status: "FAILED", lastError: message, attempts: { increment: 1 } },
        });
        failCount++;
      }
    }

    return NextResponse.json({
      success: true,
      processed: pendingEmails.length,
      successCount,
      failCount,
      mailStudioQueue: mailQueueResult,
      mailReminders,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
