import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notifyExamKvkkConsent } from "@/lib/mail-studio/event-mail";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, kvkkConsent, candidateName, candidateEmail, deviceInfo } = body;

    if (!token || !kvkkConsent || !candidateName || !candidateEmail) {
      return NextResponse.json({ error: "Token, KVKK onayı, Ad Soyad ve E-posta zorunludur" }, { status: 400 });
    }

    const link = await prisma.examLink.findUnique({
      where: { token },
      include: {
        exam: true,
        tenant: true,
      },
    });

    if (!link) {
      return NextResponse.json({ error: "Gecersiz sınav linki" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const userRole = session?.user ? (session.user as any).role : null;
    const activeModules = JSON.parse(link.tenant?.activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav modulu bu yirket icin aktif degil." }, { status: 403 });
    }

    if (link.isUsed) {
      return NextResponse.json({ error: "Bu sınav linki daha once kullanılmıytır." }, { status: 400 });
    }

    if (new Date() > link.expiresAt) {
      return NextResponse.json({ error: "Bu sınav linkinin gecerlilik suresi dolmuytur." }, { status: 400 });
    }

    const reqHeaders = await headers();
    const ipAddress = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "0.0.0.0";
    const rawUserAgent = reqHeaders.get("user-agent") || "Bilinmiyor";

    const enrichedDeviceInfo = {
      ...(deviceInfo || {}),
      rawUserAgent,
      ipAddress,
      detectedAt: new Date().toISOString(),
    };

    const deviceString = JSON.stringify(enrichedDeviceInfo);

    try {
      await notifyExamKvkkConsent(link.tenantId, candidateEmail, {
        companyName: link.tenant.name,
        candidateName,
        candidateEmail,
        examTitle: link.exam.title,
        linkId: link.id,
        ipAddress,
        deviceInfo: enrichedDeviceInfo,
      });
    } catch (mailErr) {
      console.error("KVKK onay maili gönderilemedi:", mailErr);
    }

    let result = await prisma.examResult.findUnique({
      where: { linkId: link.id },
    });

    if (!result) {
      result = await prisma.examResult.create({
        data: {
          tenantId: link.tenantId,
          examId: link.examId,
          linkId: link.id,
          candidateName,
          candidateEmail,
          correctCount: 0,
          wrongCount: 0,
          emptyCount: 50,
          score: 0,
          durationMinutes: 0,
        },
      });
    } else {
      if (result.isSubmitted) {
        return NextResponse.json({ error: "Bu sınav oturumu zaten tamamlanmıytır." }, { status: 400 });
      }
    }

    await prisma.examLink.update({
      where: { id: link.id },
      data: {
        isUsed: true,
        usedAt: new Date(),
        ipAddress,
        userAgent: deviceString,
      },
    });

    return NextResponse.json({
      success: true,
      resultId: result.id,
      examTitle: link.exam.title,
      maxDuration: link.exam.maxDuration,
    });
  } catch (error: any) {
    console.error("Sınav baylatuma hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası oluytu" }, { status: 500 });
  }
}
