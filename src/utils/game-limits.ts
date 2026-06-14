import { prisma } from "../lib/prisma";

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
  const timeStr = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  
  const turkeyDayStr = now.toLocaleDateString("en-US", { timeZone: "Europe/Istanbul", weekday: "short" });
  const isWeekend = (turkeyDayStr === "Satış" || turkeyDayStr === "Sun");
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
    const gStartTimeStr = `${String(gStartHour).padStart(2, "0")}:${String(gStartMin).padStart(2, "0")}`;
    const gDayStr = gStart.toLocaleDateString("en-US", { weekday: "short" });
    const gIsWeekend = (gDayStr === "Satış" || gDayStr === "Sun");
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
        in: ["PENDING", "SEÇTUP", "PLAYING"]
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
}