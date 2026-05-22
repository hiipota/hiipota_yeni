import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const periodId = searchParams.get("periodId");
  const evaluateeId = searchParams.get("evaluateeId");

  if (!periodId || !evaluateeId) {
    return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
  }

  try {
    // 1. Fetch settings
    const settings = await prisma.evaluationSettings.findUnique({
      where: { tenantId: session.user.tenantId },
    });

    if (!settings) {
      return NextResponse.json({ error: "Değerlendirme ayarları bulunamadı" }, { status: 404 });
    }

    // 2. Fetch all completed participants for this evaluatee
    const participants = await prisma.evalParticipant.findMany({
      where: { periodId, evaluateeId, status: "COMPLETED" },
      include: { 
        responses: {
          include: {
            question: true
          }
        } 
      },
    });

    if (participants.length === 0) {
      return NextResponse.json({ error: "Henüz tamamlanmış değerlendirme yok" }, { status: 404 });
    }

    // 3. Calculate Scores by Relationship and Category
    const scoresByRel: any = { SELF: [], MANAGER: [], SUBORDINATE: [], PEER: [], COLLEAGUE: [], EXTERNAL: [] };
    const categoryScoresMap: any = {}; // { Category: [scores] }

    participants.forEach((p: any) => {
      const pRel = p.relationship as keyof typeof scoresByRel;
      p.responses.forEach((r: any) => {
        if (scoresByRel[pRel]) scoresByRel[pRel].push(r.score);
        
        const cat = r.question?.category || "Genel";
        if (!categoryScoresMap[cat]) categoryScoresMap[cat] = [];
        categoryScoresMap[cat].push(r.score);
      });
    });

    const getAvg = (arr: number[]) => arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;

    const relAvgs = {
      SELF: getAvg(scoresByRel.SELF),
      MANAGER: getAvg(scoresByRel.MANAGER),
      SUBORDINATE: getAvg(scoresByRel.SUBORDINATE),
      PEER: getAvg(scoresByRel.PEER),
      COLLEAGUE: getAvg(scoresByRel.COLLEAGUE),
      EXTERNAL: getAvg(scoresByRel.EXTERNAL),
    };

    const categories = Object.entries(categoryScoresMap).map(([name, scores]: [string, any]) => ({
      name,
      score: Number(getAvg(scores).toFixed(1)),
      fullMark: 5
    }));

    // Apply Weights
    const finalScore = (
      (relAvgs.SELF * (settings.weightSelf / 100)) +
      (relAvgs.MANAGER * (settings.weightManager / 100)) +
      (relAvgs.SUBORDINATE * (settings.weightSubordinate / 100)) +
      (relAvgs.PEER * (settings.weightPeer / 100)) +
      (relAvgs.COLLEAGUE * (settings.weightColleague / 100)) +
      (relAvgs.EXTERNAL * (settings.weightExternal / 100))
    );

    // 4. Update or Create Result record
    const result = await prisma.evalResult.upsert({
      where: { evaluateeId_periodId: { evaluateeId, periodId } },
      update: { finalScore, updatedAt: new Date() },
      create: {
        tenantId: session.user.tenantId,
        periodId,
        evaluateeId,
        finalScore,
        status: "PENDING",
      },
    });

    // 5. Calculate Dept Average (Benchmark)
    const evaluatee = await prisma.employee.findUnique({ where: { id: evaluateeId } });
    const deptAverageData = await prisma.evalResponse.findMany({
      where: {
        participant: {
          periodId,
          evaluatee: { department: evaluatee?.department || "" }
        }
      },
      select: { score: true }
    });
    
    const deptAverage = Number(getAvg(deptAverageData.map((d: any) => d.score)).toFixed(1));

    return NextResponse.json({
      finalScore: Number(finalScore.toFixed(1)),
      averages: relAvgs,
      deptAverage,
      categories,
      evaluateeName: `${evaluatee?.firstName} ${evaluatee?.lastName}`,
      aiSuggestions: result.aiSuggestions ? JSON.parse(result.aiSuggestions) : null,
      strengths: result.strengths ? JSON.parse(result.strengths) : [],
      weaknesses: result.weaknesses ? JSON.parse(result.weaknesses) : [],
      potentialScore: result.potentialScore || 3.0
    });
  } catch (error) {
    console.error("360 Report Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
