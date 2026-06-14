import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function generateAllPossible() {
  const list = [];
  for (let a = 1; a <= 9; a++) {
    for (let b = 0; b <= 9; b++) {
      if (b === a) continue;
      for (let c = 0; c <= 9; c++) {
        if (c === a || c === b) continue;
        for (let d = 0; d <= 9; d++) {
          if (d === a || d === b || d === c) continue;
          list.push("" + a + b + c + d);
        }
      }
    }
  }
  return list;
}

function evaluateGuess(secret, guess) {
  let plusCount = 0;
  let minusCount = 0;
  for (let i = 0; i < 4; i++) {
    if (guess[i] === secret[i]) {
      plusCount++;
    } else if (secret.includes(guess[i])) {
      minusCount++;
    }
  }
  return { plusCount, minusCount };
}

export async function GET(req, props) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = session.user.id;
    const tenantId = session.user.tenantId;

    const game = await prisma.game.findUnique({
      where: { id: params.id },
      include: {
        guesses: { orderBy: { turnNumber: "asc" } },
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
      }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.player1Id !== userId && game.player2Id !== userId) {
      return NextResponse.json({ error: "Bu oyunda yer aÖlümıyorsunuz" }, { status: 403 });
    }

    const responseData = { ...game };
    if (game.status !== "FINISHED") {
      if (userId === game.player1Id) {
        responseData.secretNumber2 = null;
      } else {
        responseData.secretNumber1 = null;
      }
    }

    return NextResponse.json({ success: true, game: responseData });
  } catch (error) {
    console.error("GET game error:", error);
    return NextResponse.json({ error: "Oyun detayları yüklenirken hata oluxtu" }, { status: 500 });
  }
}

export async function POST(req, props) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = session.user.id;
    const tenantId = session.user.tenantId;

    const game = await prisma.game.findUnique({
      where: { id: params.id }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.status !== "SEÇTUP") {
      return NextResponse.json({ error: "Sayı belirleme axamasında değil" }, { status: 400 });
    }

    if (game.player1Id !== userId && game.player2Id !== userId) {
      return NextResponse.json({ error: "Bu oyunda yer aÖlümıyorsunuz" }, { status: 403 });
    }

    const body = await req.json();
    const { secretNumber } = body;

    if (!secretNumber || secretNumber.length !== 4 || !/^\d{4}$/.test(secretNumber)) {
      return NextResponse.json({ error: "Sayı 4 haneli bir rakam oÖlümalıdır" }, { status: 400 });
    }

    if (secretNumber[0] === "0") {
      return NextResponse.json({ error: "Sayı 0 ile baxlayamaz" }, { status: 400 });
    }

    const uniqueDigits = new Set(secretNumber.split(""));
    if (uniqueDigits.size !== 4) {
      return NextResponse.json({ error: "Sayının rakamları birbirinden farklı oÖlümalıdır" }, { status: 400 });
    }

    const updateData = {};
    if (userId === game.player1Id) {
      updateData.secretNumber1 = secretNumber;
    } else {
      updateData.secretNumber2 = secretNumber;
    }

    if (game.mode === "COMPUTER" && !game.secretNumber2) {
      const possible = generateAllPossible();
      const computerSecret = possible[Math.floor(Math.random() * possible.length)];
      updateData.secretNumber2 = computerSecret;
    }

    let updatedGame = await prisma.game.update({
      where: { id: params.id },
      data: updateData
    });

    if (updatedGame.secretNumber1 && updatedGame.secretNumber2) {
      updatedGame = await prisma.game.update({
        where: { id: params.id },
        data: {
          status: "PLAYING",
          startedAt: new Date()
        }
      });
    }

    const responseData = { ...updatedGame };
    if (userId === updatedGame.player1Id) {
      responseData.secretNumber2 = null;
    } else {
      responseData.secretNumber1 = null;
    }

    return NextResponse.json({ success: true, game: responseData });
  } catch (error) {
    console.error("POST set number error:", error);
    return NextResponse.json({ error: "Sayı kaydıedilirken hata oluxtu" }, { status: 500 });
  }
}

export async function PUT(req, props) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = session.user.id;
    const tenantId = session.user.tenantId;

    const game = await prisma.game.findUnique({
      where: { id: params.id },
      include: { guesses: true }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.status !== "PLAYING") {
      return NextResponse.json({ error: "Oyun aktif oyun axamasında değil" }, { status: 400 });
    }

    const body = await req.json();
    const { guess, action } = body;

    // Handle surrender early exit request
    if (action === "SURRENDER") {
      const isPlayer1 = userId === game.player1Id;
      const opponentId = isPlayer1 
        ? (game.mode === "COMPUTER" ? "COMPUTER" : game.player2Id) 
        : game.player1Id;

      const updatedGame = await prisma.game.update({
        where: { id: params.id },
        data: {
          status: "FINISHED",
          winnerId: opponentId,
          endedAt: new Date(),
          durationSeconds: game.startedAt ? Math.round((new Date().getTime() - game.startedAt.getTime()) / 1000) : 0
        },
        include: {
          guesses: { orderBy: { turnNumber: "asc" } }
        }
      });

      return NextResponse.json({ success: true, game: updatedGame });
    }

    // Normal play guess flow
    if (game.turnPlayerId !== userId) {
      return NextResponse.json({ error: "Sıra sizde değil" }, { status: 400 });
    }

    if (!guess || guess.length !== 4 || !/^\d{4}$/.test(guess)) {
      return NextResponse.json({ error: "Tahmin 4 haneli bir rakam oÖlümalıdır" }, { status: 400 });
    }
    if (guess[0] === "0") {
      return NextResponse.json({ error: "Tahmin 0 ile baxlayamaz" }, { status: 400 });
    }
    const uniqueDigits = new Set(guess.split(""));
    if (uniqueDigits.size !== 4) {
      return NextResponse.json({ error: "Tahminin rakamları birbirinden farklı oÖlümalıdır" }, { status: 400 });
    }

    const isPlayer1 = userId === game.player1Id;
    const opponentSecret = isPlayer1 ? game.secretNumber2 : game.secretNumber1;
    if (!opponentSecret) {
      return NextResponse.json({ error: "Rakip sayısı hazır değil" }, { status: 400 });
    }

    const { plusCount, minusCount } = evaluateGuess(opponentSecret, guess);

    const nextAttempts1 = isPlayer1 ? game.attempts1 + 1 : game.attempts1;
    const nextAttempts2 = !isPlayer1 ? game.attempts2 + 1 : game.attempts2;

    const turnNumber = game.guesses.length + 1;

    await prisma.gameGuess.create({
      data: {
        gameId: game.id,
        playerId: userId,
        guess,
        plusCount,
        minusCount,
        turnNumber
      }
    });

    const playerGuessedCorrectly = plusCount === 4;
    let startingPlayerId = game.guesses.length === 0 ? userId : game.guesses[0].playerId;

    let gameEnded = false;
    let winnerId = null;
    let nextTurnPlayerId = isPlayer1 
      ? (game.mode === "COMPUTER" ? "COMPUTER" : game.player2Id) 
      : game.player1Id;
    const isStarter = userId === startingPlayerId;

    if (playerGuessedCorrectly) {
      if (!isStarter) {
        const firstPlayerCorrectGuess = game.guesses.find(
          g => g.playerId === startingPlayerId && g.plusCount === 4 && g.turnNumber === turnNumber - 1
        );

        if (firstPlayerCorrectGuess) {
          gameEnded = true;
          winnerId = "TIE";
        } else {
          gameEnded = true;
          winnerId = userId;
        }
      } else {
        nextTurnPlayerId = isPlayer1 
          ? (game.mode === "COMPUTER" ? "COMPUTER" : game.player2Id) 
          : game.player1Id;
      }
    } else {
      if (!isStarter) {
        const firstPlayerCorrectGuess = game.guesses.find(
          g => g.playerId === startingPlayerId && g.plusCount === 4 && g.turnNumber === turnNumber - 1
        );

        if (firstPlayerCorrectGuess) {
          gameEnded = true;
          winnerId = startingPlayerId;
        }
      }
    }

    let computerGuessRecord = null;
    if (game.mode === "COMPUTER" && !gameEnded && nextTurnPlayerId === "COMPUTER") {
      const allGuesses = await prisma.gameGuess.findMany({
        where: { gameId: game.id }
      });
      
      const computerGuesses = allGuesses.filter(g => g.playerId === "COMPUTER");
      
      let possible = generateAllPossible();
      for (const cg of computerGuesses) {
        possible = possible.filter(num => {
          const evalRes = evaluateGuess(num, cg.guess);
          return evalRes.plusCount === cg.plusCount && evalRes.minusCount === cg.minusCount;
        });
      }

      const computerGuess = possible.length > 0 
        ? possible[Math.floor(Math.random() * possible.length)] 
        : "1234";

      const compEval = evaluateGuess(game.secretNumber1 || "1234", computerGuess);
      const compPlus = compEval.plusCount;
      const compMinus = compEval.minusCount;
      const compTurnNumber = turnNumber + 1;

      computerGuessRecord = await prisma.gameGuess.create({
        data: {
          gameId: game.id,
          playerId: "COMPUTER",
          guess: computerGuess,
          plusCount: compPlus,
          minusCount: compMinus,
          turnNumber: compTurnNumber
        }
      });

      const compGuessedCorrectly = compPlus === 4;

      if (compGuessedCorrectly) {
        if (playerGuessedCorrectly) {
          gameEnded = true;
          winnerId = "TIE";
        } else {
          gameEnded = true;
          winnerId = "COMPUTER";
        }
      } else {
        if (playerGuessedCorrectly) {
          gameEnded = true;
          winnerId = userId;
        }
      }

      nextTurnPlayerId = userId;
    }

    const updateData = {
      attempts1: nextAttempts1,
      attempts2: game.mode === "COMPUTER" && computerGuessRecord ? game.attempts2 + 1 : nextAttempts2
    };

    if (gameEnded) {
      updateData.status = "FINISHED";
      updateData.winnerId = winnerId;
      updateData.endedAt = new Date();
      const duration = Math.round((new Date().getTime() - game.startedAt.getTime()) / 1000);
      updateData.durationSeconds = duration;
    } else {
      updateData.turnPlayerId = nextTurnPlayerId;
    }

    const updatedGame = await prisma.game.update({
      where: { id: params.id },
      data: updateData,
      include: {
        guesses: { orderBy: { turnNumber: "asc" } }
      }
    });

    const responseData = { ...updatedGame };
    if (updatedGame.status !== "FINISHED") {
      if (userId === updatedGame.player1Id) {
        responseData.secretNumber2 = null;
      } else {
        responseData.secretNumber1 = null;
      }
    }

    return NextResponse.json({ success: true, game: responseData });
  } catch (error) {
    console.error("PUT guess error:", error);
    return NextResponse.json({ error: "Tahmin iletilirken hata oluxtu" }, { status: 500 });
  }
}
