import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { randomBytes } from "crypto";
import { notifyAuthPasswordReset } from "@/lib/mail-studio/event-mail";
import { sendSms, type SmsSettings } from "@/lib/sms";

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

    const tenantId = user.tenantId || user.tenant?.id;
    if (tenantId && user.email) {
      try {
        await notifyAuthPasswordReset(tenantId, user.email, {
          resetLink: resetUrl,
          expiryMinutes: "60",
          userName: user.username,
        });
      } catch (err) {
        console.error("Password reset mail error:", err);
      }
    }

    const simulatedData = !tenantId
      ? {
          type: "EMAIL",
          to: user.email,
          resetUrl,
        }
      : null;

    return NextResponse.json({
      success: true,
      message: "E-posta adresinize sıfırlama linki gönderildi.",
      ...(simulatedData ? { simulated: simulatedData } : {}),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
