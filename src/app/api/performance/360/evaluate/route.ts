import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const participantId = searchParams.get("participantId");

  if (!participantId) {
    return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
  }

  try {
    const participant = await prisma.evalParticipant.findUnique({
      where: { id: participantId },
      include: {
        period: {
          include: {
            tenant: {
              select: { evaluationTemplates: true } // This is complex, we need the template questions
            }
          }
        },
        drafts: true,
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Katılımcı bulunamadı" }, { status: 404 });
    }

    // Fetch Template questions
    const template = await prisma.evalTemplate.findUnique({
      where: { id: participant.period.templateId },
    });

    const questionIds = JSON.parse(template?.questions || "[]");
    const questions = await prisma.evalQuestionTemplate.findMany({
      where: { id: { in: questionIds } },
    });

    return NextResponse.json({
      participant,
      questions,
      draft: participant.drafts[0] || null,
    });
  } catch (error) {
    console.error("360 Evaluate GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const data = await req.json();
  const { participantId, responses, isDraft } = data; // responses: [{ questionId, score, comment }]

  try {
    const participant = await prisma.evalParticipant.findUnique({
      where: { id: participantId },
    });

    if (!participant) {
      return NextResponse.json({ error: "Katılımcı bulunamadı" }, { status: 404 });
    }

    if (isDraft) {
      await prisma.evalDraft.upsert({
        where: { participantId },
        update: { data: JSON.stringify(responses), updatedAt: new Date() },
        create: {
          tenantId: participant.tenantId,
          participantId,
          data: JSON.stringify(responses),
        },
      });
      return NextResponse.json({ success: true, message: "Taslak kaydedildi" });
    }

    // Final Submission - STIRCT VALIDATION (Min 50 chars for comments)
    for (const resp of responses) {
      if (resp.comment && resp.comment.trim().length > 0 && resp.comment.trim().length < 50) {
        return NextResponse.json({ 
          error: "Yorumlar en az 50 karakter olmalıdır.", 
          questionId: resp.questionId 
        }, { status: 400 });
      }
    }

    // Save Responses
    const responseData = responses.map((resp: any) => ({
      tenantId: participant.tenantId,
      participantId,
      questionId: resp.questionId,
      score: resp.score,
      comment: resp.comment,
    }));

    await prisma.evalResponse.createMany({
      data: responseData,
    });

    // Update Participant status
    await prisma.evalParticipant.update({
      where: { id: participantId },
      data: { status: "COMPLETED", completedAt: new Date() },
    });

    // Remove draft
    await prisma.evalDraft.deleteMany({
      where: { participantId },
    });

    return NextResponse.json({ success: true, message: "Değerlendirme tamamlandı" });
  } catch (error) {
    console.error("360 Evaluate POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
