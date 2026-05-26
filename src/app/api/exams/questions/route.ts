import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const resultId = searchParams.get("resultId");

    if (!resultId) {
      return NextResponse.json({ error: "Sınav oturum ID'si eksik" }, { status: 400 });
    }

    const result = await prisma.examResult.findUnique({
      where: { id: resultId },
      include: {
        exam: {
          include: {
            questions: {
              orderBy: { orderNo: "asc" }
            }
          }
        },
        tenant: {
          select: { activeModules: true }
        },
        answers: true
      }
    });

    if (!result) {
      return NextResponse.json({ error: "Gecersiz sınav oturumu" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const userRole = session?.user ? (session.user as any).role : null;
    const activeModules = JSON.parse(result.tenant?.activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav modulu bu yirket icin aktif degil." }, { status: 403 });
    }

    if (result.isSubmitted) {
      return NextResponse.json({ error: "Bu sınav oturumu zaten tamamlanmıytır." }, { status: 403 });
    }

    // Guvenlik: Dogru yıklar (correctOption) asla adaya gonderilmez!
    const safeQuestions = result.exam.questions.map(q => ({
      id: q.id,
      questionText: q.questionText,
      paragraphText: q.paragraphText,
      optionA: q.optionA,
      optionB: q.optionB,
      optionC: q.optionC,
      optionD: q.optionD,
      optionE: q.optionE,
      difficulty: q.difficulty,
      orderNo: q.orderNo
    }));

    return NextResponse.json({
      success: true,
      questions: safeQuestions,
      examTitle: result.exam.title,
      maxDuration: result.exam.maxDuration,
      durationMinutes: result.durationMinutes,
      isSubmitted: result.isSubmitted,
      otpId: result.otpId,
      savedAnswers: result.answers.map(a => ({
        questionId: a.questionId,
        selectedOption: a.selectedOption,
        timeSpentSeconds: a.timeSpentSeconds
      }))
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
