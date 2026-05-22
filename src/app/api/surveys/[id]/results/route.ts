import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tid = (session.user as any).tenantId;

  // Handle Legacy Surveys
  if (id.startsWith("legacy-")) {
    const aid = Number(id.replace("legacy-", ""));
    const answers: any[] = await prisma.$queryRawUnsafe(`
      SELECT s.id as soru_id, s.soru_metni, c.cevap, c.free_text
      FROM cma_cevap c
      JOIN cma_soru s ON c.soru_id = s.id
      WHERE c.anket_id = ?
    `, aid);
    
    // Group answers by question ID
    const grouped: Record<number, any> = {};
    answers.forEach(a => {
      const qid = Number(a.soru_id);
      if (!grouped[qid]) grouped[qid] = { id: qid, text: a.soru_metni, ratings: [], comments: [] };
      if (a.cevap) grouped[qid].ratings.push(a.cevap);
      if (a.free_text) grouped[qid].comments.push(a.free_text);
    });

    const questions = Object.values(grouped).map((g: any) => ({
      id: `q-legacy-${g.id}`,
      text: g.text,
      type: g.ratings.length > 0 ? "RATING" : "TEXT",
      average: g.ratings.length > 0 ? g.ratings.reduce((a: any, b: any) => a + b, 0) / g.ratings.length : 0,
      count: g.ratings.length || g.comments.length,
      comments: g.comments.slice(0, 10)
    }));

    return NextResponse.json({ questions, totalResponses: answers.length / 5 }); // Approx
  }

  // Handle Modern Surveys
  const survey = await (prisma.survey as any).findUnique({
    where: { id },
    include: {
      tenant: {
        select: {
          _count: { select: { employees: true } }
        }
      },
      questions: {
        orderBy: { order: "asc" },
        include: {
          answers: {
            include: {
              response: {
                include: {
                  employee: {
                    select: { department: true }
                  }
                }
              }
            }
          }
        }
      },
      previousSurvey: {
        select: {
          id: true,
          title: true,
          questions: {
            include: {
              answers: { select: { value: true } }
            }
          }
        }
      }
    }
  });

  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const totalEmployees = survey.tenant?._count?.employees || 100; // Fallback to 100 for percentage
  const totalResponses = await prisma.surveyResponse.count({ where: { surveyId: id } });

  const departmentStats: Record<string, { total: number, sum: number, count: number }> = {};

  const questions = (survey.questions || []).map((q: any) => {
    const answers = q.answers || [];
    const qTotalAnswers = answers.length;

    if (q.type === "RATING") {
      let sum = 0;
      let count = 0;
      for (const a of answers) {
        const n = parseFloat(a.value);
        if (!isNaN(n)) {
          sum += n;
          count++;
          
          // Department-based tracking
          const dept = a.response?.employee?.department || "Diğer";
          if (!departmentStats[dept]) departmentStats[dept] = { total: 0, sum: 0, count: 0 };
          departmentStats[dept].sum += n;
          departmentStats[dept].count += 1;
        }
      }

      // Benchmarking with previous survey
      let prevAverage = null;
      if (survey.previousSurvey) {
        const prevQ = (survey.previousSurvey.questions || []).find((pq: any) => pq.text === q.text);
        if (prevQ) {
          const prevAnswers = (prevQ.answers || []).map((pa: any) => parseFloat(pa.value)).filter((v: any) => !isNaN(v));
          if (prevAnswers.length > 0) {
            prevAverage = prevAnswers.reduce((a: any, b: any) => a + b, 0) / prevAnswers.length;
          }
        }
      }

      return { 
        id: q.id, 
        text: q.text, 
        type: q.type, 
        average: count > 0 ? sum / count : 0, 
        count,
        prevAverage 
      };
    }

    if (q.type === "TEXT") {
      return { 
        id: q.id, 
        text: q.text, 
        type: q.type, 
        answers: answers.map((a: any) => ({ 
          value: a.value, 
          department: a.response?.employee?.department || "Bilinmiyor" 
        })).slice(0, 50) 
      };
    }

    // SINGLE_CHOICE, MULTIPLE_CHOICE, YES_NO
    const countMap: Record<string, number> = {};
    for (const a of answers) {
      if (a.value.includes("|||")) {
        const parts = a.value.split("|||");
        for (const p of parts) { countMap[p] = (countMap[p] || 0) + 1; }
      } else {
        countMap[a.value] = (countMap[a.value] || 0) + 1;
      }
    }

    const divisor = qTotalAnswers || 1;
    return {
      id: q.id, text: q.text, type: q.type,
      distribution: Object.entries(countMap).map(([value, count]) => ({
        value, count, percentage: Math.round((count / divisor) * 100),
      })).sort((a, b) => b.count - a.count),
    };
  });

  const depts = Object.entries(departmentStats).map(([name, data]) => ({
    name,
    average: data.count > 0 ? data.sum / data.count : 0,
    count: data.count
  }));

  return NextResponse.json({ 
    questions, 
    totalResponses, 
    totalEmployees,
    departmentStats: depts,
    aiReport: survey.aiReport,
    benchmarking: survey.previousSurvey ? { id: survey.previousSurvey.id, title: survey.previousSurvey.title } : null
  });
}
