import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { sendSms, type SmsSettings } from "@/lib/sms";
import { passwordChangedSmsTemplate } from "@/lib/mailer";

const EXAMPLE_PASSWORD = "Hiipota@2024Ornek";
const PASSWORD_HISTORY_LIMIT = 3;

/**
 * POST /api/auth/reset-password
 * Token doğrular ve şifreyi günceller
 */
export async function POST(req: NextRequest) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || !newPassword) {
      return NextResponse.json({ error: "Token ve yeni şifre gerekli" }, { status: 400 });
    }

    // Şifre karmaşıklık kontrolü (Uluslararası standartlar)
    const complexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!complexityRegex.test(newPassword)) {
      return NextResponse.json({
        error: "Şifre en az 8 karakter olmalı; en az bir büyük harf, bir küçük harf, bir rakam ve bir özel karakter (@$!%*?&) içermelidir.",
      }, { status: 400 });
    }

    // Örnek şifre reddedilmeli
    if (newPassword === EXAMPLE_PASSWORD) {
      return NextResponse.json({
        error: "Örnekte gösterilen şifreyi kullanamazsınız. Lütfen kendinize özgü bir şifre belirleyin.",
      }, { status: 400 });
    }

    // Token doğrula
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: { include: { tenant: true } } },
    });

    if (!resetToken || resetToken.used || resetToken.expiresAt < new Date()) {
      return NextResponse.json({
        error: "Geçersiz veya süresi dolmuş sıfırlama linki.",
      }, { status: 400 });
    }

    const user = resetToken.user;

    // Son 3 şifreyle karşılaştır
    const history = await prisma.passwordHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: PASSWORD_HISTORY_LIMIT,
    });

    for (const h of history) {
      const isSame = await bcrypt.compare(newPassword, h.passwordHash);
      if (isSame) {
        return NextResponse.json({
          error: `Son ${PASSWORD_HISTORY_LIMIT} şifrenizden birini kullanamazsınız.`,
        }, { status: 400 });
      }
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const now = new Date();

    // Şifreyi güncelle
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        lastPasswordChange: now,
        passwordVerifiedAt: now,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // Şifre geçmişine ekle
    await prisma.passwordHistory.create({
      data: { userId: user.id, passwordHash },
    });

    // Tokeni kullanıldı olarak işaretle
    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { used: true },
    });

    // SMS bildirimi (şirket SMS aktifse)
    const smsSettingsJson = user.tenant?.smsSettings ?? "{}";
    let smsSimulated = null;
    try {
      const smsSettings: SmsSettings | null = JSON.parse(smsSettingsJson);
      if (smsSettings?.apiKey || process.env.NODE_ENV === "development") {
        const ip = req.headers.get("x-forwarded-for") ?? undefined;
        const smsResult = await sendSms(
          user.email ?? "",
          passwordChangedSmsTemplate(user.username, ip),
          smsSettings?.apiKey ? smsSettings : null
        );
        if (smsResult.simulated) {
          smsSimulated = {
            type: "SMS",
            to: user.email || "Kayıtlı telefon",
            message: smsResult.simulatedContent,
          };
        }
      }
    } catch {}

    return NextResponse.json({
      success: true,
      message: "Şifreniz başarıyla güncellendi.",
      ...(smsSimulated ? { simulated: smsSimulated } : {}),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * GET /api/auth/reset-password?token=xxx
 * Token geçerliliğini kontrol eder
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ valid: false, error: "Token eksik" });

  const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });

  if (!resetToken || resetToken.used || resetToken.expiresAt < new Date()) {
    return NextResponse.json({ valid: false, error: "Geçersiz veya süresi dolmuş link" });
  }

  return NextResponse.json({ valid: true });
}
