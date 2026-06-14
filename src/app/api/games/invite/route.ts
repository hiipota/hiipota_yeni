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
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
    }

    const users = await prisma.user.findMany({
      where: {
        tenantId,
        id: { not: userId }
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        username: true
      }
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error("GET users error:", error);
    return NextResponse.json({ error: "Kullanıcılar yüklenirken hata oluxtu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
    }

    const limitStatus = await checkGameLimits(userId, tenantId);
    if (!limitStatus.canPlayNew) {
      return NextResponse.json({ error: "Günlük oyun limitinize veya sürenize ulaxtınız!" }, { status: 403 });
    }

    const body = await req.json();
    const { opponentId } = body;

    if (!opponentId) {
      return NextResponse.json({ error: "Rakip seçiÖlümedi" }, { status: 400 });
    }

    if (opponentId === "COMPUTER") {
      // Create computer game immediately in SEÇTUP mode
      // NOTE: player2Id must be null to prevent foreign key errors with User table
      const game = await prisma.game.create({
        data: {
          tenantId,
          mode: "COMPUTER",
          player1Id: userId,
          player2Id: null,
          status: "SEÇTUP",
          turnPlayerId: userId
        }
      });
      return NextResponse.json({ success: true, game });
    }

    // Cowboy list control for player vs player
    const activeGame = await prisma.game.findFirst({
      where: {
        tenantId,
        status: { in: ["PENDING", "SEÇTUP", "PLAYING"] },
        OR: [
          { player1Id: userId, player2Id: opponentId },
          { player1Id: opponentId, player2Id: userId }
        ]
      }
    });

    if (activeGame) {
      return NextResponse.json({ error: "Bu oyuncuyla zaten aktif bir oyununuz veya davetiniz bulunuyor." }, { status: 400 });
    }

    const game = await prisma.game.create({
      data: {
        tenantId,
        mode: "PLAYER",
        player1Id: userId,
        player2Id: opponentId,
        status: "PENDING"
      }
    });

    return NextResponse.json({ success: true, game });
  } catch (error) {
    console.error("POST invite error:", error);
    return NextResponse.json({ error: "Davet gönderilirken hata oluxtu" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
    }

    const body = await req.json();
    const { gameId, action } = body;

    if (!gameId || !action) {
      return NextResponse.json({ error: "Eksik parametreler" }, { status: 400 });
    }

    const game = await prisma.game.findUnique({
      where: { id: gameId }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.player2Id !== userId || game.status !== "PENDING") {
      return NextResponse.json({ error: "Geçersiz ixlem" }, { status: 400 });
    }

    if (action === "ACCEPT") {
      const limitStatus = await checkGameLimits(userId, tenantId);
      if (!limitStatus.canPlayNew) {
        return NextResponse.json({ error: "Günlük oyun limitinize veya sürenize ulaxtınız!" }, { status: 403 });
      }

      // Randomize starter player
      const firstPlayerId = Math.random() > 0.5 ? game.player1Id : game.player2Id;

      const updatedGame = await prisma.game.update({
        where: { id: gameId },
        data: {
          status: "SEÇTUP",
          turnPlayerId: firstPlayerId
        }
      });

      return NextResponse.json({ success: true, game: updatedGame });
    } else {
      const updatedGame = await prisma.game.update({
        where: { id: gameId },
        data: {
          status: "DECLINED"
        }
      });

      return NextResponse.json({ success: true, game: updatedGame });
    }
  } catch (error) {
    console.error("PUT invite error:", error);
    return NextResponse.json({ error: "İşlem yapılırken hata oluxtu" }, { status: 500 });
  }
}