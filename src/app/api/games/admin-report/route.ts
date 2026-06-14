import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const role = (session.user as any).role;
    if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN" && role !== "HR_ADMIN") {
      return NextResponse.json({ error: "Bu ixlem için yetkiniz yok" }, { status: 403 });
    }
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
    }

    const games = await prisma.game.findMany({
      where: { tenantId },
      include: {
        player1: {
          select: { id: true, firstName: true, lastName: true, email: true, username: true }
        },
        player2: {
          select: { id: true, firstName: true, lastName: true, email: true, username: true }
        }
      },
      orderBy: { startedAt: "desc" }
    });

    // Compute summary analytics
    let totalGames = 0;
    let totalVSComputer = 0;
    let totalVSPlayer = 0;
    let totalDurationSeconds = 0;
    let completedGamesCount = 0;

    for (const g of games) {
      totalGames++;
      if (g.mode === "COMPUTER") {
        totalVSComputer++;
      } else {
        totalVSPlayer++;
      }

      if (g.status === "FINISHED") {
        completedGamesCount++;
        totalDurationSeconds += g.durationSeconds || 0;
      }
    }

    const avgDurationMin = completedGamesCount > 0 
      ? Math.round((totalDurationSeconds / completedGamesCount) / 60) 
      : 0;

    return NextResponse.json({
      summary: {
        totalGames,
        totalVSComputer,
        totalVSPlayer,
        completedGamesCount,
        avgDurationMin
      },
      games
    });
  } catch (error) {
    console.error("GET admin report error:", error);
    return NextResponse.json({ error: "Rapor yüklenirken hata oluxtu" }, { status: 500 });
  }
}