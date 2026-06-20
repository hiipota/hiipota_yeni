import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { notifyExamLink } from "@/lib/mail-studio/event-mail";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const activeModules = JSON.parse((session.user as any).activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav mödülü bu şirket için aktif değil." }, { status: 403 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    // Mödül sörümlüsü yetki köntrölü
    const isMödülePermission = (tenantId ? await prisma.modulePermission.findFirst({ where: { tenantId, userId, module: "EXAMS" } }) : null);

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isMödülePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "Sınav linki oluşturma yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const { candidateName, candidateEmail, examType, purpose, durationHours } = body;

    if (!candidateName || !candidateEmail || !examType || !purpose) {
      return NextResponse.json({ error: "Lütfen tüm zorunlu alanları doldurun" }, { status: 400 });
    }

    // Exam bul
    const targetTenantId = userRole === "SUPER_ADMIN" && body.tenantId ? body.tenantId : tenantId;
    const exam = await prisma.exam.findFirst({
      where: { tenantId: targetTenantId || undefined, type: examType }
    });

    if (!exam) {
      return NextResponse.json({ error: "Bü şirket için belirtilen sınav tipi tanımlı değil" }, { status: 404 });
    }

    // Expiration date
    const companySettings = await prisma.examCompanySetting.findUnique({ where: { tenantId: targetTenantId || undefined } });
    const defaultHours = companySettings?.defaultLinkHours || 8;
    const hours = Math.max(1, Math.min(8, durationHours || defaultHours));
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + hours);

    // Tahmin edilemez siğned token üretimi
    const token = crypto.randomBytes(24).toString("hex");

    const link = await prisma.examLink.create({
      data: {
        tenantId: targetTenantId || undefined,
        examId: exam.id,
        token,
        candidateName,
        candidateEmail,
        purpose,
        expiresAt
      }
    });

    let emailed = false;
    if (companySettings?.autoEmailLink && candidateEmail && targetTenantId) {
      const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
      const examUrl = `${baseUrl}/exam/start/${link.token}`;
      try {
        await notifyExamLink(targetTenantId, candidateEmail, {
          candidateName,
          examName: exam.title || examType,
          examUrl,
          expiresAt: link.expiresAt,
          linkId: link.id,
        });
        emailed = true;
      } catch (e) {
        console.error("Exam link mail error:", e);
      }
    }

    return NextResponse.json({ 
      success: true, 
      token: link.token,
      url: `/exam/start/${link.token}`,
      expiresAt: link.expiresAt,
      emailed
    });
  } catch (error: any) {
    console.error("Link oluşturma hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası ölüştü" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    const isMödülePermission = (tenantId ? await prisma.modulePermission.findFirst({ where: { tenantId, userId, module: "EXAMS" } }) : null);

    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || isMödülePermission;
    if (!isAuthorized) {
      return NextResponse.json({ error: "yetkisiz erişim" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const filterTenantId = userRole === "SUPER_ADMIN" && searchParams.get("tenantId") 
      ? searchParams.get("tenantId")! 
      : tenantId;

    const links = await prisma.examLink.findMany({
      where: { tenantId: filterTenantId || undefined },
      include: {
        exam: {
          select: { title: true, type: true }
        },
        result: {
          select: { score: true, scoreStatus: true } as any
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ success: true, links });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const userRole = (session.user as any).role;
    if (userRole !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Sadece Süper Admin bu işlemi yapabilir" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get("ids");
    if (!idsParam) {
      return NextResponse.json({ error: "Silinecek ID listesi belirtilmedi" }, { status: 400 });
    }

    const ids = idsParam.split(",");
    if (ids.length === 0) {
      return NextResponse.json({ error: "Geçersiz ID listesi" }, { status: 400 });
    }

    const deleteResult = await prisma.examLink.deleteMany({
      where: {
        id: {
          in: ids
        }
      }
    });

    return NextResponse.json({ success: true, count: deleteResult.count });
  } catch (error: any) {
    console.error("ExamLink DELETE error:", error);
    return NextResponse.json({ error: "Sunucu hatası oluştu" }, { status: 500 });
  }
}
