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

  if (!periodId) return NextResponse.json({ error: "Dönem seçilmedi" }, { status: 400 });

  try {
    const participants = await prisma.evalParticipant.findMany({
      where: { periodId, tenantId: session.user.tenantId },
      include: {
        evaluator: { select: { firstName: true, lastName: true, email: true } },
        evaluatee: { select: { firstName: true, lastName: true } },
        externalReviewer: { select: { firstName: true, lastName: true, email: true } }
      }
    });

    const formatted = participants.map((p: any) => ({
      id: p.id,
      evaluatorName: p.evaluator ? `${p.evaluator.firstName} ${p.evaluator.lastName}` : (p.externalReviewer ? `${p.externalReviewer.firstName} ${p.externalReviewer.lastName}` : null),
      evaluatorEmail: p.evaluator?.email,
      externalEmail: p.externalReviewer?.email,
      evaluateeName: `${p.evaluatee.firstName} ${p.evaluatee.lastName}`,
      relationship: p.relationship,
      status: p.status
    }));

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Monitoring Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
