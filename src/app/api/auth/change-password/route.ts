import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const PASSWORD_HISTORY_LIMIT = 3;

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.email) {
      return NextResponse.json({ error: "Oturum bulunamadı." }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Mevcut şifre ve yeni şifre gerekli." }, { status: 400 });
    }

    // Complexity
    const complexityRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!complexityRegex.test(newPassword)) {
      return NextResponse.json({
        error: "Şifre en az 8 karakter olmalı; büyük/küçük harf, rakam ve özel karakter (@$!%*?&) içermelidir.",
      }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı." }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash || "");
    if (!isMatch) {
      return NextResponse.json({ error: "Mevcut şifreniz hatalı." }, { status: 400 });
    }

    // Check history
    const history = await prisma.passwordHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: PASSWORD_HISTORY_LIMIT,
    });

    for (const h of history) {
      const isSame = await bcrypt.compare(newPassword, h.passwordHash);
      if (isSame) {
        return NextResponse.json({
          error: `Son ${PASSWORD_HISTORY_LIMIT} şifrenizden birini kullanamazsınız. Lütfen farklı bir şifre girin.`,
        }, { status: 400 });
      }
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const now = new Date();

    // Update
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

    // Save to history
    await prisma.passwordHistory.create({
      data: { userId: user.id, passwordHash },
    });

    return NextResponse.json({ success: true, message: "Şifreniz güncellendi." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
