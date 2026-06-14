const fs = require('fs');
const path = require('path');

const files = {
  "src/utils/game-limits.ts": `import { prisma } from "../lib/prisma";

export async function getGameSettings(tenantId: string) {
  let settings = await prisma.gameSetting.findUnique({
    where: { tenantId }
  });
  if (!settings) {
    settings = await prisma.gameSetting.create({
      data: {
        tenantId,
        workStartHour: "09:00",
        workEndHour: "18:00",
        workMaxGames: 3,
        workMaxDurationMin: 30,
        nonWorkMaxGames: 10,
        nonWorkMaxDurationMin: 120
      }
    });
  }
  return settings;
}

export async function checkGameLimits(userId: string, tenantId: string) {
  const settings = await getGameSettings(tenantId);
  const now = new Date();
  
  // Turkey timezone is UTC+3.
  const turkeyTimeStr = now.toLocaleTimeString("tr-TR", { timeZone: "Europe/Istanbul", hour12: false });
  const parts = turkeyTimeStr.split(":");
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const timeStr = \`\${String(hours).padStart(2, "0")}:\${String(minutes).padStart(2, "0")}\`;
  
  const turkeyDayStr = now.toLocaleDateString("en-US", { timeZone: "Europe/Istanbul", weekday: "short" });
  const isWeekend = (turkeyDayStr === "Sat" || turkeyDayStr === "Sun");
  const isWorkHours = !isWeekend && (timeStr >= settings.workStartHour && timeStr <= settings.workEndHour);

  // Today start in Europe/Istanbul
  const todayStart = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
  todayStart.setHours(0, 0, 0, 0);
  
  // Find all games of today
  const games = await prisma.game.findMany({
    where: {
      tenantId,
      OR: [
        { player1Id: userId },
        { player2Id: userId }
      ],
      startedAt: {
        gte: new Date(todayStart.getTime() - 3 * 3600 * 1000)
      }
    }
  });

  const gamesToday = games.filter(g => {
    const gDate = new Date(g.startedAt.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
    return gDate.toDateString() === todayStart.toDateString();
  });

  let totalGamesWork = 0;
  let totalDurationWork = 0;
  let totalGamesNonWork = 0;
  let totalDurationNonWork = 0;

  for (const g of gamesToday) {
    const gStart = new Date(g.startedAt.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
    const gStartHour = gStart.getHours();
    const gStartMin = gStart.getMinutes();
    const gStartTimeStr = \`\${String(gStartHour).padStart(2, "0")}:\&` + `\${String(gStartMin).padStart(2, "0")}\`;
    const gDayStr = gStart.toLocaleDateString("en-US", { weekday: "short" });
    const gIsWeekend = (gDayStr === "Sat" || gDayStr === "Sun");
    const gIsWorkHours = !gIsWeekend && (gStartTimeStr >= settings.workStartHour && gStartTimeStr <= settings.workEndHour);

    const duration = g.durationSeconds || 0;

    if (gIsWorkHours) {
      totalGamesWork++;
      totalDurationWork += duration;
    } else {
      totalGamesNonWork++;
      totalDurationNonWork += duration;
    }
  }

  const workMaxDurationSec = settings.workMaxDurationMin * 60;
  const nonWorkMaxDurationSec = settings.nonWorkMaxDurationMin * 60;

  const limitExceededWork = (totalGamesWork >= settings.workMaxGames) || (totalDurationWork >= workMaxDurationSec);
  const limitExceededNonWork = (totalGamesNonWork >= settings.nonWorkMaxGames) || (totalDurationNonWork >= nonWorkMaxDurationSec);

  const activeGame = await prisma.game.findFirst({
    where: {
      tenantId,
      OR: [
        { player1Id: userId },
        { player2Id: userId }
      ],
      status: {
        in: ["PENDING", "SETUP", "PLAYING"]
      }
    }
  });

  const canPlayNew = activeGame ? true : (isWorkHours ? !limitExceededWork : !limitExceededNonWork);

  return {
    isWorkHours,
    isWeekend,
    timeStr,
    settings,
    stats: {
      work: {
        played: totalGamesWork,
        durationMin: Math.round(totalDurationWork / 60),
        maxGames: settings.workMaxGames,
        maxDurationMin: settings.workMaxDurationMin,
        exceeded: limitExceededWork
      },
      nonWork: {
        played: totalGamesNonWork,
        durationMin: Math.round(totalDurationNonWork / 60),
        maxGames: settings.nonWorkMaxGames,
        maxDurationMin: settings.nonWorkMaxDurationMin,
        exceeded: limitExceededNonWork
      }
    },
    hasActiveGame: !!activeGame,
    activeGameId: activeGame?.id || null,
    canPlayNew
  };
}`,

  "src/app/api/games/active/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkGameLimits } from "@/utils/game-limits";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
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

    // 4. Get active games (SETUP or PLAYING)
    const activeGames = await prisma.game.findMany({
      where: {
        tenantId,
        status: { in: ["SETUP", "PLAYING"] },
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

    return NextResponse.json({
      limitStatus,
      incomingInvites,
      outgoingInvites,
      activeGames,
      recentGames
    });
  } catch (error) {
    console.error("GET active games error:", error);
    return NextResponse.json({ error: "Oyunlar yüklenirken hata oluştu" }, { status: 500 });
  }
}`,

  "src/app/api/games/admin-report/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const role = (session.user as any).role;
    if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN" && role !== "HR_ADMIN") {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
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
    return NextResponse.json({ error: "Rapor yüklenirken hata oluştu" }, { status: 500 });
  }
}`,

  "src/app/api/games/admin-settings/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGameSettings } from "@/utils/game-limits";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    }
    const settings = await getGameSettings(tenantId);
    return NextResponse.json(settings);
  } catch (error) {
    console.error("GET game settings error:", error);
    return NextResponse.json({ error: "Ayarlar yüklenirken hata oluştu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userRole = (session.user as any).role;
    if (userRole !== "SUPER_ADMIN" && userRole !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    }
    const body = await req.json();
    const {
      workStartHour,
      workEndHour,
      workMaxGames,
      workMaxDurationMin,
      nonWorkMaxGames,
      nonWorkMaxDurationMin
    } = body;

    const settings = await prisma.gameSetting.upsert({
      where: { tenantId },
      update: {
        workStartHour: workStartHour || "09:00",
        workEndHour: workEndHour || "18:00",
        workMaxGames: Number(workMaxGames) ?? 3,
        workMaxDurationMin: Number(workMaxDurationMin) ?? 30,
        nonWorkMaxGames: Number(nonWorkMaxGames) ?? 10,
        nonWorkMaxDurationMin: Number(nonWorkMaxDurationMin) ?? 120
      },
      create: {
        tenantId,
        workStartHour: workStartHour || "09:00",
        workEndHour: workEndHour || "18:00",
        workMaxGames: Number(workMaxGames) ?? 3,
        workMaxDurationMin: Number(workMaxDurationMin) ?? 30,
        nonWorkMaxGames: Number(nonWorkMaxGames) ?? 10,
        nonWorkMaxDurationMin: Number(nonWorkMaxDurationMin) ?? 120
      }
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("POST game settings error:", error);
    return NextResponse.json({ error: "Ayarlar kaydedilirken hata oluştu" }, { status: 500 });
  }
}`,

  "src/app/api/games/invite/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkGameLimits } from "@/utils/game-limits";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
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
    return NextResponse.json({ error: "Kullanıcılar yüklenirken hata oluştu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    }

    const limitStatus = await checkGameLimits(userId, tenantId);
    if (!limitStatus.canPlayNew) {
      return NextResponse.json({ error: "Günlük oyun limitinize veya sürenize ulaştınız!" }, { status: 403 });
    }

    const body = await req.json();
    const { opponentId } = body;

    if (!opponentId) {
      return NextResponse.json({ error: "Rakip seçilmedi" }, { status: 400 });
    }

    if (opponentId === "COMPUTER") {
      // Create computer game immediately in SETUP mode
      // NOTE: player2Id must be null to prevent foreign key errors with User table
      const game = await prisma.game.create({
        data: {
          tenantId,
          mode: "COMPUTER",
          player1Id: userId,
          player2Id: null,
          status: "SETUP",
          turnPlayerId: userId
        }
      });
      return NextResponse.json({ success: true, game });
    }

    // Cowboy list control for player vs player
    const activeGame = await prisma.game.findFirst({
      where: {
        tenantId,
        status: { in: ["PENDING", "SETUP", "PLAYING"] },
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
    return NextResponse.json({ error: "Davet gönderilirken hata oluştu" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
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
      return NextResponse.json({ error: "Geçersiz işlem" }, { status: 400 });
    }

    if (action === "ACCEPT") {
      const limitStatus = await checkGameLimits(userId, tenantId);
      if (!limitStatus.canPlayNew) {
        return NextResponse.json({ error: "Günlük oyun limitinize veya sürenize ulaştınız!" }, { status: 403 });
      }

      // Randomize starter player
      const firstPlayerId = Math.random() > 0.5 ? game.player1Id : game.player2Id;

      const updatedGame = await prisma.game.update({
        where: { id: gameId },
        data: {
          status: "SETUP",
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
    return NextResponse.json({ error: "İşlem yapılırken hata oluştu" }, { status: 500 });
  }
}`,

  "src/app/api/games/stats/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function maskName(firstName: string | null, lastName: string | null, username: string) {
  const f = firstName || "";
  const l = lastName || "";
  if (!f && !l) {
    if (username.length > 3) {
      return username.slice(0, 2) + "***" + username.slice(-1);
    }
    return "***";
  }
  const maskString = (str: string) => {
    if (str.length === 0) return "";
    if (str.length === 1) return str + "***";
    return str[0] + "***";
  };
  return (maskString(f) + " " + maskString(l)).trim();
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    }

    const allFinishedGames = await prisma.game.findMany({
      where: {
        tenantId,
        status: "FINISHED"
      }
    });

    const now = new Date();
    const todayStart = new Date(now.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));
    todayStart.setHours(0, 0, 0, 0);

    const day = todayStart.getDay();
    const diff = todayStart.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(todayStart);
    weekStart.setDate(diff);

    const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

    let playedToday = 0;
    let playedWeek = 0;
    let playedMonth = 0;
    let playedAllTime = 0;
    let winsAllTime = 0;
    let lossesAllTime = 0;
    let tiesAllTime = 0;
    let bestAttempts = Infinity;
    let bestDuration = Infinity;

    for (const g of allFinishedGames) {
      const isP1 = g.player1Id === userId;
      const isP2 = g.player2Id === userId;

      if (!isP1 && !isP2) continue;

      playedAllTime++;
      const gDate = new Date(g.startedAt.toLocaleString("en-US", { timeZone: "Europe/Istanbul" }));

      if (gDate.toDateString() === todayStart.toDateString()) {
        playedToday++;
      }
      if (gDate >= weekStart) {
        playedWeek++;
      }
      if (gDate >= monthStart) {
        playedMonth++;
      }

      if (g.winnerId === userId) {
        winsAllTime++;
        const attempts = isP1 ? g.attempts1 : g.attempts2;
        const duration = g.durationSeconds || Infinity;
        if (attempts < bestAttempts) {
          bestAttempts = attempts;
          bestDuration = duration;
        } else if (attempts === bestAttempts) {
          if (duration < bestDuration) {
            bestDuration = duration;
          }
        }
      } else if (g.winnerId === "TIE") {
        tiesAllTime++;
      } else {
        lossesAllTime++;
      }
    }

    const companyUsers = await prisma.user.findMany({
      where: { tenantId },
      select: { id: true, firstName: true, lastName: true, username: true }
    });

    const userMap = new Map();
    for (const u of companyUsers) {
      userMap.set(u.id, u);
    }

    const statsMap = new Map();
    for (const g of allFinishedGames) {
      if (g.player1Id) {
        if (!statsMap.has(g.player1Id)) {
          statsMap.set(g.player1Id, { id: g.player1Id, wins: 0, losses: 0, ties: 0, total: 0, bestAttempts: Infinity, bestDuration: Infinity });
        }
        const s = statsMap.get(g.player1Id);
        s.total++;
        if (g.winnerId === g.player1Id) {
          s.wins++;
          if (g.attempts1 < s.bestAttempts) {
            s.bestAttempts = g.attempts1;
            s.bestDuration = g.durationSeconds || Infinity;
          } else if (g.attempts1 === s.bestAttempts) {
            if ((g.durationSeconds || Infinity) < s.bestDuration) {
              s.bestDuration = g.durationSeconds || Infinity;
            }
          }
        } else if (g.winnerId === "TIE") {
          s.ties++;
        } else {
          s.losses++;
        }
      }

      if (g.player2Id && g.player2Id !== "COMPUTER") {
        if (!statsMap.has(g.player2Id)) {
          statsMap.set(g.player2Id, { id: g.player2Id, wins: 0, losses: 0, ties: 0, total: 0, bestAttempts: Infinity, bestDuration: Infinity });
        }
        const s = statsMap.get(g.player2Id);
        s.total++;
        if (g.winnerId === g.player2Id) {
          s.wins++;
          if (g.attempts2 < s.bestAttempts) {
            s.bestAttempts = g.attempts2;
            s.bestDuration = g.durationSeconds || Infinity;
          } else if (g.attempts2 === s.bestAttempts) {
            if ((g.durationSeconds || Infinity) < s.bestDuration) {
              s.bestDuration = g.durationSeconds || Infinity;
            }
          }
        } else if (g.winnerId === "TIE") {
          s.ties++;
        } else {
          s.losses++;
        }
      }
    }

    const allStats = Array.from(statsMap.values());

    const zihinBukuculer = allStats
      .filter(s => s.bestAttempts !== Infinity)
      .map(s => {
        const u = userMap.get(s.id);
        const name = u ? maskName(u.firstName, u.lastName, u.username) : "Gizli Kullanıcı";
        return {
          id: s.id,
          name,
          bestAttempts: s.bestAttempts,
          bestDuration: s.bestDuration === Infinity ? null : s.bestDuration
        };
      })
      .sort((a, b) => {
        if (a.bestAttempts !== b.bestAttempts) return a.bestAttempts - b.bestAttempts;
        return (a.bestDuration || 99999) - (b.bestDuration || 99999);
      })
      .slice(0, 10);

    const ustaTahminciler = allStats
      .filter(s => s.wins > 0)
      .map(s => {
        const u = userMap.get(s.id);
        const name = u ? maskName(u.firstName, u.lastName, u.username) : "Gizli Kullanıcı";
        return {
          id: s.id,
          name,
          wins: s.wins
        };
      })
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 10);

    const yenilmezler = allStats
      .filter(s => s.total >= 3)
      .map(s => {
        const u = userMap.get(s.id);
        const name = u ? maskName(u.firstName, u.lastName, u.username) : "Gizli Kullanıcı";
        const winRate = Math.round((s.wins / s.total) * 100);
        return {
          id: s.id,
          name,
          winRate,
          total: s.total
        };
      })
      .sort((a, b) => b.winRate - a.winRate)
      .slice(0, 10);

    let myRankZihin = null;
    if (bestAttempts !== Infinity) {
      const allWinnersSorted = allStats
        .filter(s => s.bestAttempts !== Infinity)
        .sort((a, b) => {
          if (a.bestAttempts !== b.bestAttempts) return a.bestAttempts - b.bestAttempts;
          return a.bestDuration - b.bestDuration;
        });
      const rankIdx = allWinnersSorted.findIndex(s => s.id === userId);
      if (rankIdx !== -1) myRankZihin = rankIdx + 1;
    }

    return NextResponse.json({
      personal: {
        userId,
        playedToday,
        playedWeek,
        playedMonth,
        playedAllTime,
        wins: winsAllTime,
        losses: lossesAllTime,
        ties: tiesAllTime,
        bestAttempts: bestAttempts === Infinity ? null : bestAttempts,
        bestDuration: bestDuration === Infinity ? null : bestDuration,
        myRankZihin
      },
      leaderboards: {
        zihinBukuculer,
        ustaTahminciler,
        yenilmezler
      }
    });
  } catch (error) {
    console.error("GET stats error:", error);
    return NextResponse.json({ error: "İstatistikler yüklenirken hata oluştu" }, { status: 500 });
  }
}`,

  "src/app/api/games/[id]/route.ts": `import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function generateAllPossible() {
  const list: string[] = [];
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

function evaluateGuess(secret: string, guess: string) {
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

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    const game = await prisma.game.findUnique({
      where: { id: params.id }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.status !== "SETUP") {
      return NextResponse.json({ error: "Sayı belirleme aşamasında değil" }, { status: 400 });
    }

    if (game.player1Id !== userId && game.player2Id !== userId) {
      return NextResponse.json({ error: "Bu oyunda yer almıyorsunuz" }, { status: 403 });
    }

    const body = await req.json();
    const { secretNumber } = body;

    if (!secretNumber || secretNumber.length !== 4 || !/^\d{4}$/.test(secretNumber)) {
      return NextResponse.json({ error: "Sayı 4 haneli bir rakam olmalıdır" }, { status: 400 });
    }

    if (secretNumber[0] === "0") {
      return NextResponse.json({ error: "Sayı 0 ile başlayamaz" }, { status: 400 });
    }

    const uniqueDigits = new Set(secretNumber.split(""));
    if (uniqueDigits.size !== 4) {
      return NextResponse.json({ error: "Sayının rakamları birbirinden farklı olmalıdır" }, { status: 400 });
    }

    const updateData = {} as any;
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

    const responseData = { ...updatedGame } as any;
    if (userId === updatedGame.player1Id) {
      responseData.secretNumber2 = null;
    } else {
      responseData.secretNumber1 = null;
    }

    return NextResponse.json({ success: true, game: responseData });
  } catch (error) {
    console.error("POST set number error:", error);
    return NextResponse.json({ error: "Sayı kaydedilirken hata oluştu" }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  try {
    const params = await props.params;
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    const game = await prisma.game.findUnique({
      where: { id: params.id },
      include: { guesses: true }
    });

    if (!game || game.tenantId !== tenantId) {
      return NextResponse.json({ error: "Oyun bulunamadı" }, { status: 404 });
    }

    if (game.status !== "PLAYING") {
      return NextResponse.json({ error: "Oyun aktif oyun aşamasında değil" }, { status: 400 });
    }

    if (game.turnPlayerId !== userId) {
      return NextResponse.json({ error: "Sıra sizde değil" }, { status: 400 });
    }

    const body = await req.json();
    const { guess } = body;

    if (!guess || guess.length !== 4 || !/^\d{4}$/.test(guess)) {
      return NextResponse.json({ error: "Tahmin 4 haneli bir rakam olmalıdır" }, { status: 400 });
    }
    if (guess[0] === "0") {
      return NextResponse.json({ error: "Tahmin 0 ile başlayamaz" }, { status: 400 });
    }
    const uniqueDigits = new Set(guess.split(""));
    if (uniqueDigits.size !== 4) {
      return NextResponse.json({ error: "Tahminin rakamları birbirinden farklı olmalıdır" }, { status: 400 });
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
    let winnerId: string | null = null;
    let nextTurnPlayerId = isPlayer1 ? game.player2Id : game.player1Id;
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
        nextTurnPlayerId = isPlayer1 ? game.player2Id : game.player1Id;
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
    } as any;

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

    const responseData = { ...updatedGame } as any;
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
    return NextResponse.json({ error: "Tahmin iletilirken hata oluştu" }, { status: 500 });
  }
}`,

};

console.log("Rewriting game API and utility files directly in UTF-8...");

for (const [file, content] of Object.entries(files)) {
  const filePath = path.resolve(file);
  
  // Create parent directory if doesn't exist
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  
  // Write content in UTF-8
  fs.writeFileSync(filePath, content, "utf8");
  console.log("Successfully wrote UTF-8 file:", filePath);
}
