import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const survey = await prisma.survey.findUnique({ where: { id } });
  if (!survey || survey.status !== "ACTIVE") {
    return NextResponse.json({ error: "Anket aktif değil" }, { status: 400 });
  }

  const { answers } = await req.json();
  if (!answers || !Array.isArray(answers)) {
    return NextResponse.json({ error: "Yanıtlar gerekli" }, { status: 400 });
  }

  const employeeId = (session.user as any).employeeId || (session.user as any).id;
  
  if (!survey.isAnonymous && employeeId) {
    const existing = await prisma.surveyResponse.findFirst({
      where: { surveyId: id, employeeId: employeeId }
    });
    if (existing) {
      return NextResponse.json({ error: "Bu anketi daha önce doldurdunuz." }, { status: 400 });
    }
  }

  const finalEmployeeId = survey.isAnonymous ? null : employeeId;

  const response = await prisma.surveyResponse.create({
    data: {
      surveyId: id,
      employeeId,
      answers: { create: answers.map((a: any) => ({ questionId: a.questionId, value: a.value })) },
    },
  });

  return NextResponse.json({ success: true, responseId: response.id });
}
