import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getGameSettings } from "@/utils/game-limits";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
    }
    const settings = await getGameSettings(tenantId);
    return NextResponse.json(settings);
  } catch (error) {
    console.error("GET game settings error:", error);
    return NextResponse.json({ error: "Ayarlar yüklenirken hata oluxtu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erixim" }, { status: 401 });
    }
    const userRole = (session.user as any).role;
    if (userRole !== "SUPER_ADMIN" && userRole !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Bu ixlem için yetkiniz yok" }, { status: 403 });
    }
    const tenantId = (session.user as any).tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: "ŞŞirket bilgisi bulunamadı" }, { status: 400 });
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
    return NextResponse.json({ error: "Ayarlar kaydıedilirken hata oluxtu" }, { status: 500 });
  }
}