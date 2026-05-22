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
  const evaluateeId = searchParams.get("evaluateeId");

  if (!evaluateeId) {
    return NextResponse.json({ error: "Personel seçilmedi" }, { status: 400 });
  }

  try {
    const results = await prisma.evalResult.findMany({
      where: { evaluateeId, tenantId: session.user.tenantId },
      include: {
        period: {
          select: { name: true, startDate: true }
        }
      },
      orderBy: { period: { startDate: 'asc' } }
    });

    const trendData = results.map((r: any) => ({
      name: r.period.name,
      score: r.finalScore,
    }));

    return NextResponse.json(trendData);
  } catch (error) {
    console.error("Trends Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
