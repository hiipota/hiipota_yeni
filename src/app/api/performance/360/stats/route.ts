import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const activePeriods = await prisma.evalPeriod.findMany({
      where: { tenantId, status: "ACTIVE" },
      include: {
        _count: {
          select: {
            participants: true,
          }
        }
      }
    });

    const totalParticipants = activePeriods.reduce((acc, p) => acc + p._count.participants, 0);
    
    const completedParticipants = await prisma.evalParticipant.count({
      where: { 
        tenantId, 
        status: "COMPLETED",
        period: { status: "ACTIVE" }
      }
    });

    const completionRate = totalParticipants > 0 
      ? Math.round((completedParticipants / totalParticipants) * 100) 
      : 0;

    const pendingEvaluations = await prisma.evalParticipant.count({
      where: {
        tenantId,
        status: { not: "COMPLETED" },
        period: { status: "ACTIVE" }
      }
    });

    return NextResponse.json({
      completionRate,
      pendingEvaluations,
      activePeriods: activePeriods.length,
      totalParticipants
    });
  } catch (error) {
    console.error("360 Stats GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
