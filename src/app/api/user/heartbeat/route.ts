import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import fs from "fs";
import path from "path";

// Throttling: Son heartbeat veritabanı yazma zamanını tutan in-memory cache
// userId -> lastUpdatedTimestamp
const heartbeatWriteThrottleCache = new Map<string, number>();

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { path: currentPath } = await req.json();
  const userId = session.user.id;
  const now = new Date();
  const nowMs = now.getTime();

  // Throttling kontrolü: Son yazma üzerinden 60 saniye geçmediyse yazma sorgularını pas geçeceğiz
  const lastWriteTime = heartbeatWriteThrottleCache.get(userId);
  const shouldSkipWrite = lastWriteTime && (nowMs - lastWriteTime) < 60000;

  try {
    // Check if user still exists to avoid Prisma errors
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true, email: true, firstName: true, lastName: true }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 401 });
    }

    if (!shouldSkipWrite) {
      // Update User lastSeenAt - Yalnızca throttling süresi dolduğunda yaz
      await prisma.user.update({
        where: { id: userId },
        data: {
          lastSeenAt: now,
          currentPath: currentPath || null,
        } as any,
      });
      // Son yazma zamanını cache'e kaydet
      heartbeatWriteThrottleCache.set(userId, nowMs);
    }

    // Handle Session Log
    let sessionLogId = (session.user as any).sessionLogId;
    const model = (prisma as any).sessionLog;

    if (!sessionLogId) {
      // Look for any ACTIVE session for this user
      let existingActiveLog: any = null;
      if (model) {
        existingActiveLog = await model.findFirst({
          where: { userId, status: "ACTIVE" },
          orderBy: { loginAt: 'desc' }
        });
      } else {
        const results: any[] = await prisma.$queryRawUnsafe(`
          SELECT id FROM SessionLog 
          WHERE userId = '${userId}' AND status = 'ACTIVE' 
          ORDER BY loginAt DESC LIMIT 1
        `);
        existingActiveLog = results[0];
      }

      if (existingActiveLog) {
        sessionLogId = existingActiveLog.id;
      } else {
        // Create new log if none exists
        const headersList = await headers();
        const ip = headersList.get("x-forwarded-for") || "127.0.0.1";
        const ua = headersList.get("user-agent") || "unknown";
        
        const tId = user.tenantId;

        if (model) {
          const newLog = await model.create({
            data: {
              userId, 
              tenantId: tId, 
              username: user.email || "unknown", 
              firstName: user.firstName || "User", 
              lastName: user.lastName || userId.substring(0, 5),
              loginAt: now, 
              lastSeenAt: now, 
              status: "ACTIVE",
              lastModule: currentPath || "/panel", 
              ipAddress: ip, 
              userAgent: ua
            }
          });
          sessionLogId = newLog.id;
        } else {
          // RAW SQL INSERT with validated IDs
          const id = `sl_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
          await prisma.$executeRawUnsafe(`
            INSERT INTO SessionLog (id, userId, tenantId, username, firstName, lastName, loginAt, lastSeenAt, status, lastModule, ipAddress, userAgent, minutesActive)
            VALUES ('${id}', '${userId}', ${tId ? `'${tId}'` : 'NULL'}, '${user.email}', '${user.firstName || 'User'}', '${user.lastName || ''}', '${now.toISOString()}', '${now.toISOString()}', 'ACTIVE', '${currentPath || '/panel'}', '${ip}', '${ua}', 0)
          `);
          sessionLogId = id;
        }
        // Yeni session oluşturulduğu için throttling cache'i temizle/başlat ki hemen yazsın
        heartbeatWriteThrottleCache.set(userId, nowMs);
      }
    }

    if (sessionLogId) {
      if (model) {
        const log = await model.findUnique({ where: { id: sessionLogId } });
        if (log) {
          if (log.status === "PASSIVE") {
            return NextResponse.json({ success: false, reason: "SESSION_KILLED" }, { status: 401 });
          }
          if (!shouldSkipWrite) {
            const minutesActive = Math.floor((now.getTime() - new Date(log.loginAt).getTime()) / 60000);
            await model.update({
              where: { id: sessionLogId },
              data: { lastSeenAt: now, lastModule: currentPath || log.lastModule, minutesActive }
            });
          }
        }
      } else {
        const logs: any[] = await prisma.$queryRawUnsafe(`SELECT loginAt, lastModule, status FROM SessionLog WHERE id = '${sessionLogId}'`);
        if (logs[0]) {
          if (logs[0].status === 'PASSIVE') {
            return NextResponse.json({ success: false, reason: "SESSION_KILLED" }, { status: 401 });
          }
          if (!shouldSkipWrite) {
            const minutesActive = Math.floor((now.getTime() - new Date(logs[0].loginAt).getTime()) / 60000);
            await prisma.$executeRawUnsafe(`
              UPDATE SessionLog 
              SET lastSeenAt = '${now.toISOString()}', 
                  lastModule = '${currentPath || logs[0].lastModule}', 
                  minutesActive = ${minutesActive}
              WHERE id = '${sessionLogId}' AND status = 'ACTIVE'
            `);
          }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    const logMsg = `[${new Date().toISOString()}] Heartbeat ERROR for User ${userId}: ${error.message}\n`;
    try {
      fs.promises.appendFile(path.join(process.cwd(), "heartbeat_error.log"), logMsg).catch(() => {});
    } catch (e) {}
    console.error("Heartbeat internal error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
