import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { callAI } from "@/lib/ai-service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const survey = await (prisma.survey as any).findUnique({
    where: { id },
    include: {
      questions: {
        include: {
          answers: {
            include: {
              response: {
                include: {
                  employee: { select: { department: true } }
                }
              }
            }
          }
        }
      }
    }
  });

  if (!survey) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Prepare data for AI
  const ratings = (survey.questions || []).filter((q: any) => q.type === "RATING").map((q: any) => {
    const scores = (q.answers || []).map((a: any) => parseFloat(a.value)).filter((v: any) => !isNaN(v));
    const avg = scores.length > 0 ? scores.reduce((a: any, b: any) => a + b, 0) / scores.length : 0;
    return `${q.text}: ${avg.toFixed(2)}/5`;
  });

  const comments = (survey.questions || []).filter((q: any) => q.type === "TEXT").flatMap((q: any) => 
    (q.answers || []).map((a: any) => `- [${a.response?.employee?.department || "Bilinmiyor"}] ${a.value}`)
  ).slice(0, 50);

  const prompt = `
    Aşağıdaki çalışan memnuniyeti anketi verilerini analiz et:
    Anket: ${survey.title}
    
    [Sayısal Ortalamalar]
    ${ratings.join("\n")}
    
    [Çalışan Yorumları]
    ${comments.join("\n")}
    
    Lütfen şu başlıklarla profesyonel bir İK analizi yap (Türkçe):
    1. Genel Durum Özeti
    2. Departman Bazlı Öne Çıkanlar
    3. Kritik Sorunlar ve Riskler
    4. Stratejik İyileştirme Önerileri
    
    Markdown formatında yanıt ver.
  `;

  try {
    const aiResponse = await callAI(survey.tenantId, prompt);
    
    await (prisma.survey as any).update({
      where: { id },
      data: { aiReport: aiResponse.text }
    });

    return NextResponse.json({ success: true, report: aiResponse.text });
  } catch (error: any) {
    console.error("AI Analysis Error:", error);
    return NextResponse.json({ error: error.message || "AI Analysis failed" }, { status: 500 });
  }
}
