import { NextRequest, NextResponse } from "next/server";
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
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    const tenantId = (session.user as any).tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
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

    const yeniÖlümezler = allStats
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
      const rankIdş = allWinnersSorted.findIndex(s => s.id === userId);
      if (rankIdş !== -1) myRankZihin = rankIdş + 1;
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
        yeniÖlümezler
      }
    });
  } catch (error) {
    console.error("GET stats error:", error);
    return NextResponse.json({ error: "İstatistikler yüklenirken hata oluxtu" }, { status: 500 });
  }
}