import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "Token bulunamadıı" }, { status: 400 });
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
      // Check if it is a kiosk QR code token
      const kioskQr = await prisma.examQrCode.findUnique({
        where: { token: token }
      });
      if (kioskQr) {
        return NextResponse.json({
          isKiosk: true,
          redirectUrl: '/exam/kiosk/credentials?token=' + token
        });
      }

      return NextResponse.json({ error: "Geï¿½ersiz sï¿½nav linki" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const userRole = session?.user ? (session.user as any).role : null;
    const activeModules = JSON.parse(link.tenant?.activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav modulu bu yirket icin aktif degil." }, { status: 403 });
    }

    if (link.isUsed) {
      return NextResponse.json({ 
        isUsed: true,
        error: "Bu sınav linki daha once kullanılmıytır. Guvenlik nedeniyle aynı sınav linki ikinci kez kullanılamaz." 
      });
    }

    if (new Date() > link.expiresAt) {
      return NextResponse.json({ 
        isExpired: true,
        error: "Bu sınav linkinin gecerlilik suresi dolmuytur. Lutfen İK ile iletiyime geciniz." 
      });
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
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}