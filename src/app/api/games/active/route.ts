import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkGameLimits } from "@/utils/game-limits";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    let tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      const firstTenant = await prisma.tenant.findFirst({ select: { id: true } });
      if (firstTenant) {
        tenantId = firstTenant.id;
      } else {
        return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
      }
    }

    // 1. Get limits status
    const limitStatus = await checkGameLimits(userId, tenantId);

    // 2. Get incoming invitations
    const incomingInvites = await prisma.game.findMany({
      where: {
        tenantId,
        player2Id: userId,
        status: "PENDING"
      },
      include: {
        player1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      },
      orderBy: { startedAt: "desc" }
    });

    // 3. Get outgoing invitations
    const outgoingInvites = await prisma.game.findMany({
      where: {
        tenantId,
        player1Id: userId,
        status: "PENDING"
      },
      include: {
        player2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      },
      orderBy: { startedAt: "desc" }
    });

    // 4. Get active games (SEÇTUP or PLAYING)
    const activeGames = await prisma.game.findMany({
      where: {
        tenantId,
        status: { in: ["SEÇTUP", "PLAYING"] },
        OR: [
          { player1Id: userId },
          { player2Id: userId }
        ]
      },
      include: {
        player1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        },
        player2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      },
      orderBy: { startedAt: "desc" }
    });

    // 5. Get recent 5 finished games
    const recentGames = await prisma.game.findMany({
      where: {
        tenantId,
        status: { in: ["FINISHED", "DECLINED", "CANCELLED"] },
        OR: [
          { player1Id: userId },
          { player2Id: userId }
        ]
      },
      include: {
        player1: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        },
        player2: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            username: true
          }
        }
      },
      orderBy: { endedAt: "desc" },
      take: 5
    });

    // Mask secret numbers for security (anti-cheat)
    const maskedActiveGames = activeGames.map((g: any) => {
      const copy = { ...g };
      if (copy.status !== "FINISHED") {
        if (userId === copy.player1Id) {
          copy.secretNumber2 = null;
        } else {
          copy.secretNumber1 = null;
        }
      }
      return copy;
    });

    const maskedRecentGames = recentGames.map((g: any) => {
      const copy = { ...g };
      if (copy.status !== "FINISHED") {
        if (userId === copy.player1Id) {
          copy.secretNumber2 = null;
        } else {
          copy.secretNumber1 = null;
        }
      }
      return copy;
    });

    return NextResponse.json({
      limitStatus,
      incomingInvites,
      outgoingInvites,
      activeGames: maskedActiveGames,
      recentGames: maskedRecentGames
    });
  } catch (error) {
    console.error("GET active games error:", error);
    return NextResponse.json({ error: "Oyunlar yüklenirken hata oluxtu" }, { status: 500 });
  }
}
