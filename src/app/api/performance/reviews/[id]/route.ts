import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const review = await prisma.performanceReview.findUnique({
    where: { id: params.id },
    include: {
      employee: { select: { firstName: true, lastName: true, department: true, title: true, photoUrl: true } },
      reviewer: { select: { firstName: true, lastName: true } }
    }
  });

  return NextResponse.json({ review });
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { surveyData, feedback, status } = body;

  // Skor hesaplama (Basit ortalama)
  let competencyScore = 0;
  if (surveyData) {
    const answers = JSON.parse(surveyData);
    const scores = Object.values(answers) as number[];
    if (scores.length > 0) {
      competencyScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    }
  }

  const review = await prisma.performanceReview.update({
    where: { id: params.id },
    data: {
      surveyData,
      feedback,
      competencyScore,
      overallScore: competencyScore, // Şimdilik hedefler hariç
      status: status || "SUBMITTED"
    }
  });

  return NextResponse.json({ success: true, review });
}
