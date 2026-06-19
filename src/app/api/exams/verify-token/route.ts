import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (entry.count >= 12) {
    return false;
  }
  entry.count++;
  return true;
}

export async function GET(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || req.ip || "unknown";
    if (!checkRateLimit(ip)) {
      return NextResponse.json({ error: "�ok fazla istek yap�ld�." }, { status: 429 });
    }

    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "Token bulunamad���" }, { status: 400 });
    }

    const link = await prisma.examLink.findUnique({
      where: { token },
      include: {
        exam: {
          select: { title: true, type: true, maxDuration: true }
        },
        tenant: {
          select: { activeModules: true }
        }
      }
    });

    if (!link) {
      const kioskQr = await prisma.examQrCode.findUnique({
        where: { token: token }
      });
      if (kioskQr) {
        return NextResponse.json({
          isKiosk: true,
          redirectUrl: '/exam/kiosk/credentials?token=' + token
        });
      }
      return NextResponse.json({ error: "Ge�ersiz s�nav linki" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const userRole = session?.user ? (session.user as any).role : null;
    const activeModules = JSON.parse(link.tenant?.activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "S�nav mod�l� bu �irket i�in aktif de�il." }, { status: 403 });
    }

    if (link.isUsed) {
      return NextResponse.json({ 
        isUsed: true,
        error: "Bu s�nav linki daha �nce kullan�lm��t�r. G�venlik nedeniyle ayn� s�nav linki ikinci kez kullan�lamaz." 
      });
    }

    if (new Date() > link.expiresAt) {
      return NextResponse.json({ 
        isExpired: true,
        error: "Bu s�nav linkinin ge�erlilik s�resi dolmu�tur. L�tfen �K ile ileti�ime ge�iniz." 
      });
    }

    const companySettings = await prisma.examCompanySetting.findUnique({ where: { tenantId: link.tenantId } });
    if (companySettings?.bindLinkToDevice) {
      if (!link.ipAddress) {
        await prisma.examLink.update({ where: { id: link.id }, data: { ipAddress: ip } });
      } else if (link.ipAddress !== ip) {
        return NextResponse.json({ error: "Bu s�nav linki ba�ka bir cihaza ba�lanm��t�r." }, { status: 403 });
      }
    }

    if (!link.usedAt && companySettings?.autoEmailLink && link.candidateEmail) {
      try {
        const mailer = await import('@/lib/mailer');
        if (mailer && mailer.sendMail) {
          await mailer.sendMail(
            link.candidateEmail,
            "S�nav�n�z Ba�lat�ld�",
            "S�nav linkinize giri� yap�ld� ve oturumunuz ba�lad�. Ba�ar�lar dileriz."
          );
        }
      } catch (e) {}
      await prisma.examLink.update({ where: { id: link.id }, data: { usedAt: new Date() } });
    }

    return NextResponse.json({ 
      success: true, 
      link: {
        id: link.id,
        candidateName: link.candidateName,
        candidateEmail: link.candidateEmail,
        purpose: link.purpose,
        examTitle: link.exam.title,
        examType: link.exam.type,
        maxDuration: link.exam.maxDuration
      }
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatas���" }, { status: 500 });
  }
}
