import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateExamSession } from "@/lib/exam-session-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { resultId, token, elapsedMinutes, answer } = body;

    const sessionCheck = await validateExamSession(resultId, token);
    if (!sessionCheck.ok) {
      return NextResponse.json({ error: sessionCheck.error }, { status: sessionCheck.status });
    }

    const result = sessionCheck.result;
    const updateData: any = {};
    if (elapsedMinutes !== undefined) {
      updateData.durationMinutes = elapsedMinutes;
    }

    if (Object.keys(updateData).length > 0) {
      await prisma.examResult.update({
        where: { id: resultId },
        data: updateData
      });
    }

    // Eger anlık cevap verildiyse (autosave)
    if (answer) {
      const { questionId, selectedOption, timeSpentSeconds } = answer;
      if (questionId) {
        // Dogruluk kontrolu icin soruyu bul
        const question = await prisma.examQuestion.findUnique({
          where: { id: questionId }
        });

        if (question) {
          const isCorrect = selectedOption === question.correctOption;

          // Mevcut cevabı ara
          const existingAnswer = await prisma.examAnswer.findFirst({
            where: { resultId, questionId }
          });

          if (existingAnswer) {
            await prisma.examAnswer.update({
              where: { id: existingAnswer.id },
              data: {
                selectedOption: selectedOption || null,
                isCorrect,
                timeSpentSeconds: timeSpentSeconds || 0
              }
            });
          } else {
            await prisma.examAnswer.create({
              data: {
                resultId,
                questionId,
                selectedOption: selectedOption || null,
                isCorrect,
                timeSpentSeconds: timeSpentSeconds || 0
              }
            });
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Save progress error:", error);
    return NextResponse.json({ error: "Sunucu hatası oluytu" }, { status: 500 });
  }
}
