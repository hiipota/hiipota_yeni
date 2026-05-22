import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const level = searchParams.get("level");

  const where: any = {};
  if (level && level !== "ALL") {
    if (level === "error") {
      where.OR = [
        { type: "ERROR" },
        { level: "error" }
      ];
    } else {
      where.level = level;
    }
  }

  const logs = await prisma.systemLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      user: { select: { username: true, email: true } },
      tenant: { select: { name: true } },
    },
  });

  return NextResponse.json(logs);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  let { level, data, sessionId } = body;
  
  if (!sessionId) sessionId = "unknown-session";
  if (!level) level = "BASIC";

  // Check if debug is enabled for this user (Unless it's an ERROR)
  if (level !== "error") {
    const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { debugEnabled: true } });
    if (!dbUser || !dbUser.debugEnabled) {
      return NextResponse.json({ success: false, reason: "Debug is disabled for this user" });
    }
  }

  // Mask sensitive data
  let dataStr = typeof data === "string" ? data : JSON.stringify(data);
  dataStr = dataStr.replace(/"password"\s*:\s*"[^"]+"/g, '"password":"***"');
  dataStr = dataStr.replace(/"token"\s*:\s*"[^"]+"/g, '"token":"***"');

  const log = await prisma.systemLog.create({
    data: {
      tenantId: session.user.tenantId!,
      userId: session.user.id,
      type: "DEBUG",
      level,
      data: dataStr,
      sessionId,
    },
  });

  // Keep only last 5 sessions per user
  // This is a simplified cleanup: find distinct sessionIds for user, if > 5, delete older.
  const userSessions = await prisma.systemLog.findMany({
    where: { userId: session.user.id },
    select: { sessionId: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  
  const distinctSessions = Array.from(new Set(userSessions.map(s => s.sessionId)));
  if (distinctSessions.length > 5) {
    const sessionsToDelete = distinctSessions.slice(5);
    await prisma.systemLog.deleteMany({
      where: {
        userId: session.user.id,
        sessionId: { in: sessionsToDelete },
      },
    });
  }

  return NextResponse.json({ success: true, log });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const { userId, debugEnabled } = await req.json();
  if (!userId || typeof debugEnabled !== "boolean") {
    return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { debugEnabled },
  });

  return NextResponse.json({ success: true });
}
