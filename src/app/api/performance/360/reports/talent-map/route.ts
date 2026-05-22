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

  if (!periodId) {
    return NextResponse.json({ error: "Dönem seçilmedi" }, { status: 400 });
  }

  try {
    const results = await prisma.evalResult.findMany({
      where: { periodId, tenantId: session.user.tenantId },
      include: {
        evaluatee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            department: true,
            title: true,
            photoUrl: true
          }
        }
      }
    });

    // 9-Box Grid Simulation: Mapping scores to 1-3 (Low, Med, High)
    // Score range is typically 1-5.
    // X-axis: Performance (finalScore)
    // Y-axis: Potential (currently we use a sub-category or mock for this demo)
    
    const mappedResults = results.map((r: any) => {
      const performance = r.finalScore;
      const potential = r.potentialScore || 3.0;

      return {
        id: r.id,
        employee: r.evaluatee,
        performanceScore: performance,
        potentialScore: potential,
        // Grid coordinates (0,0 is bottom left)
        x: performance > 4 ? 2 : performance > 3 ? 1 : 0,
        y: potential > 4 ? 2 : potential > 3 ? 1 : 0,
      };
    });

    return NextResponse.json(mappedResults);
  } catch (error) {
    console.error("Talent Map Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
