import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomBytes } from "crypto";
import { sendMail, passwordResetTemplate } from "@/lib/mailer";
import { sendSms, type SmsSettings } from "@/lib/sms";
import { passwordChangedSmsTemplate, type SmtpSettings } from "@/lib/mailer";

/**
 * POST /api/auth/forgot-password
 * Şifre sıfırlama maili / SMS bildirimi gönderir
 */
export async function POST(req: NextRequest) {
  try {
    const { username } = await req.json();
    if (!username) return NextResponse.json({ error: "Kullanıcı adı gerekli" }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { username },
      include: { tenant: true },
    });

    // Güvenlik: kullanıcı bulunamasa bile başarı mesajı dön (bilgi sızdırma önlemi)
    if (!user || !user.email) {
      return NextResponse.json({
        success: true,
        message: "E-posta adresinize sıfırlama linki gönderildi.",
        simulated: null,
      });
    }

    // Eski tokenları geçersiz kıl
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, used: false },
      data: { used: true },
    });

    // Yeni token oluştur (1 saatlik)
    const token = randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 saat

    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;

    // Mail gönder
    const smtpSettingsJson = user.tenant?.smtpSettings ?? "{}";
    const smtpSettings: SmtpSettings | null = safeJson(smtpSettingsJson);

    const mailResult = await sendMail(
      user.email,
      "Hiipota — Şifre Sıfırlama",
      passwordResetTemplate(resetUrl, user.username),
      smtpSettings?.host ? smtpSettings : null
    );

    let simulatedData = null;
    if (mailResult.simulated) {
      simulatedData = {
        type: "EMAIL",
        to: user.email,
        subject: mailResult.simulatedSubject,
        body: mailResult.simulatedBody,
        resetUrl, // DEV_MODE: linki direkt ver
      };
    }

    return NextResponse.json({
      success: true,
      message: "E-posta adresinize sıfırlama linki gönderildi.",
      ...(simulatedData ? { simulated: simulatedData } : {}),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

function safeJson(json: string): any {
  try { return JSON.parse(json); } catch { return null; }
}
