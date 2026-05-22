import { NextResponse } from "next/server";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json({ error: "Token gerekli" }, { status: 400 });
  }

  try {
    // 1. Token'a sahip dış katılımcıyı bul
    const external = await prisma.externalReviewer.findUnique({
      where: { token },
      include: {
        participants: {
          include: {
            period: true,
            evaluatee: {
              select: { firstName: true, lastName: true, title: true }
            }
          }
        }
      }
    });

    if (!external) {
      return NextResponse.json({ error: "Geçersiz token" }, { status: 404 });
    }

    if (new Date() > external.expiresAt) {
      return NextResponse.json({ error: "Değerlendirme süresi dolmuş" }, { status: 403 });
    }

    const participant = external.participants[0];
    if (!participant) {
      return NextResponse.json({ error: "İlişkili süreç bulunamadı" }, { status: 404 });
    }

    // 2. Soruları getir
    const template = await prisma.evalTemplate.findUnique({
      where: { id: participant.period.templateId },
    });

    const questionIds = JSON.parse(template?.questions || "[]");
    const questions = await prisma.evalQuestionTemplate.findMany({
      where: { id: { in: questionIds } },
    });

    return NextResponse.json({
      external,
      participant,
      questions,
    });
  } catch (error) {
    console.error("Public Eval GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const data = await req.json();
  const { token, responses } = data;

  try {
    const external = await prisma.externalReviewer.findUnique({
      where: { token },
      include: { participants: true }
    });

    if (!external || new Date() > external.expiresAt) {
      return NextResponse.json({ error: "Geçersiz veya süresi dolmuş token" }, { status: 403 });
    }

    const participant = external.participants[0];

    // Cevapları kaydet
    const responseData = responses.map((resp: any) => ({
      tenantId: participant.tenantId,
      participantId: participant.id,
      questionId: resp.questionId,
      score: resp.score,
      comment: resp.comment,
    }));

    await prisma.evalResponse.createMany({
      data: responseData,
    });

    // Durumu güncelle
    await prisma.evalParticipant.update({
      where: { id: participant.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Public Eval POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
