import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";


function seededRandom(seed) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
  }
  return function() {
    let t = h += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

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

    // Guvenlik: Dogru siklar (correctOption) asla adaya gonderilmez!
    const rand = seededRandom(resultId);
    
    // Dynamically assign targetCorrect to ensure perfectly even distribution
    const counts = [0, 0, 0, 0, 0]; // Counts for A, B, C, D, E

    const safeQuestions = result.exam.questions.map((q) => {
      const hasOptionE = q.optionE && q.optionE.trim() !== "";
      const numOptions = hasOptionE ? 5 : 4;

      // Find valid indices (0 to numOptions - 1) with the minimum count
      let minCount = Infinity;
      let bestIndices = [];
      for (let i = 0; i < numOptions; i++) {
        if (counts[i] < minCount) {
          minCount = counts[i];
          bestIndices = [i];
        } else if (counts[i] === minCount) {
          bestIndices.push(i);
        }
      }

      // Select one index randomly using seededRandom
      const randVal = rand();
      const chosenIndex = bestIndices[Math.floor(randVal * bestIndices.length)];
      counts[chosenIndex]++;

      const targetCorrect = String.fromCharCode(65 + chosenIndex);
      const targetIndex = chosenIndex;

      const originalOptions = [
        { originalKey: "A", text: q.optionA },
        { originalKey: "B", text: q.optionB },
        { originalKey: "C", text: q.optionC },
        { originalKey: "D", text: q.optionD }
      ];
      if (hasOptionE) {
        originalOptions.push({ originalKey: "E", text: q.optionE });
      }

      const correctOptObj = originalOptions.find(o => o.originalKey === q.correctOption);
      const incorrectOpts = originalOptions.filter(o => o.originalKey !== q.correctOption);

      // Shuffle incorrect options
      for (let i = incorrectOpts.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const temp = incorrectOpts[i];
        incorrectOpts[i] = incorrectOpts[j];
        incorrectOpts[j] = temp;
      }

      const displayedOptions = new Array(numOptions);
      displayedOptions[targetIndex] = correctOptObj;

      let incIdx = 0;
      for (let i = 0; i < numOptions; i++) {
        if (i !== targetIndex) {
          displayedOptions[i] = incorrectOpts[incIdx++];
        }
      }

      const optionsList = displayedOptions.map((opt, i) => ({
        key: String.fromCharCode(65 + i),
        originalKey: opt.originalKey,
        text: opt.text
      }));

      return {
        id: q.id,
        questionText: q.questionText,
        paragraphText: q.paragraphText,
        options: optionsList,
        difficulty: q.difficulty,
        orderNo: q.orderNo
      };
    });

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
