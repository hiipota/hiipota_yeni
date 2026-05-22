import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createOtp } from "@/lib/otp";
import { sendMail, twoFactorTemplate } from "@/lib/mailer";
import { sendSms } from "@/lib/sms";
import type { SmtpSettings } from "@/lib/mailer";
import type { SmsSettings } from "@/lib/sms";

/**
 * POST /api/auth/send-otp
 * 2FA için OTP üretir ve gönderir (veya simüle eder)
 */
export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "userId gerekli" }, { status: 400 });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { tenant: true },
    });

    if (!user) return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });

    const twoFactorMode = user.tenant?.twoFactorMode ?? "NONE";
    if (twoFactorMode === "NONE") {
      return NextResponse.json({ error: "2FA bu şirket için aktif değil" }, { status: 400 });
    }

    const OTP_TTL = 600; // 10 dakika
    const expiryMinutes = OTP_TTL / 60;
    let simulatedData: Record<string, any> | null = null;

    // SMS modu
    if (twoFactorMode === "SMS" || twoFactorMode === "BOTH") {
      const code = await createOtp(userId, "SMS", OTP_TTL);
      const smsSettingsJson = user.tenant?.smsSettings ?? "{}";
      const smsSettings: SmsSettings | null = JSON.parse(smsSettingsJson);
      const phone = user.email ?? ""; // Gerçekte employee.phone olmalı

      const result = await sendSms(
        phone,
        `Hiipota Giriş Kodu: ${code} (${expiryMinutes} dakika geçerli)`,
        smsSettings?.apiKey ? smsSettings : null
      );

      if (result.simulated) {
        simulatedData = {
          type: "SMS",
          to: phone || "Kayıtlı telefon numarası",
          message: result.simulatedContent,
        };
      }
    }

    // Mail modu
    if (twoFactorMode === "EMAIL" || twoFactorMode === "BOTH") {
      const code = await createOtp(userId, "EMAIL", OTP_TTL);
      const smtpSettingsJson = user.tenant?.smtpSettings ?? "{}";
      const smtpSettings: SmtpSettings | null = JSON.parse(smtpSettingsJson);

      const result = await sendMail(
        user.email ?? "",
        "Hiipota — Giriş Doğrulama Kodu",
        twoFactorTemplate(code, expiryMinutes),
        smtpSettings?.host ? smtpSettings : null
      );

      if (result.simulated) {
        simulatedData = {
          type: "EMAIL",
          to: user.email || "Kayıtlı e-posta adresi",
          subject: result.simulatedSubject,
          body: result.simulatedBody,
          code, // DEV_MODE: kodu da döndür
        };
      }
    }

    return NextResponse.json({
      success: true,
      mode: twoFactorMode,
      expiresIn: OTP_TTL,
      ...(simulatedData ? { simulated: simulatedData } : {}),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
