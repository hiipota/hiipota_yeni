import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { sendMail, sendPasswordTemplate } from "@/lib/mailer";
import type { SmtpSettings } from "@/lib/mailer";

/**
 * POST /api/admin/send-password-email
 * Seçili kullanıcıya geçici şifre maili gönderir
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const { userId } = await req.json();
  if (!userId) return NextResponse.json({ error: "Kullanıcı ID gerekli" }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tenant: true },
  });

  if (!user) return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });

  // Şirket admin sadece kendi şirketine
  if (isCompanyAdmin && user.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Bu kullanıcı için yetkiniz yok" }, { status: 403 });
  }

  if (!user.email) {
    return NextResponse.json({ error: "Kullanıcının e-posta adresi tanımlı değil" }, { status: 400 });
  }

  // Geçici şifre üret (8 karakter alfanümerik)
  const tempPassword = randomBytes(4).toString("hex").toUpperCase();
  const passwordHash = await bcrypt.hash(tempPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      lastPasswordChange: new Date(0), // Zorla şifre değiştirmeye yönlendir
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });

  // Mail gönder
  const smtpSettingsJson = user.tenant?.smtpSettings ?? "{}";
  let smtpSettings: SmtpSettings | null = null;
  try { smtpSettings = JSON.parse(smtpSettingsJson); } catch {}

  const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";

  const mailResult = await sendMail(
    user.email,
    "Hiipota — Hesap Erişim Bilgileriniz",
    sendPasswordTemplate(user.username, tempPassword, baseUrl),
    smtpSettings?.host ? smtpSettings : null
  );

  return NextResponse.json({
    success: true,
    message: `${user.email} adresine geçici şifre gönderildi.`,
    ...(mailResult.simulated
      ? {
          simulated: {
            type: "EMAIL",
            to: user.email,
            subject: mailResult.simulatedSubject,
            body: mailResult.simulatedBody,
            tempPassword, // DEV_MODE: şifreyi göster
          },
        }
      : {}),
  });
}
