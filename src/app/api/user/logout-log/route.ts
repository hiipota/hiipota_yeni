import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { reason } = await req.json();
  const userId = session.user.id;

  try {
    const now = new Date();
    
    // Update User table
    await prisma.user.update({
      where: { id: userId },
      data: {
        lastLogoutAt: now,
        logoutReason: reason || "MANUAL",
        lastSeenAt: null, 
      } as any,
    }).catch(() => {});

    // Update SessionLog table - Find any ACTIVE session for this user
    const model = (prisma as any).sessionLog;
    let activeLogId = (session.user as any).sessionLogId;

    if (!activeLogId) {
      // Find the most recent active log for this user if ID is missing
      if (model) {
        const log = await model.findFirst({
          where: { userId, status: "ACTIVE" },
          orderBy: { loginAt: "desc" }
        });
        if (log) activeLogId = log.id;
      } else {
        const results: any[] = await prisma.$queryRawUnsafe(`
          SELECT id FROM SessionLog 
          WHERE userId = '${userId}' AND status = 'ACTIVE' 
          ORDER BY loginAt DESC LIMIT 1
        `);
        if (results[0]) activeLogId = results[0].id;
      }
    }

    if (activeLogId) {
      if (model) {
        const log = await model.findUnique({ where: { id: activeLogId } });
        if (log && log.status === "ACTIVE") {
          const minutesActive = Math.floor((now.getTime() - new Date(log.loginAt).getTime()) / 60000);
          await model.update({
            where: { id: activeLogId },
            data: {
              logoutAt: now,
              logoutReason: reason || "MANUAL",
              status: "PASSIVE",
              minutesActive
            }
          });
        }
      } else {
        const logs: any[] = await prisma.$queryRawUnsafe(`SELECT loginAt FROM SessionLog WHERE id = '${activeLogId}'`);
        if (logs[0]) {
          const minutesActive = Math.floor((now.getTime() - new Date(logs[0].loginAt).getTime()) / 60000);
          await prisma.$executeRawUnsafe(`
            UPDATE SessionLog 
            SET logoutAt = '${now.toISOString()}', 
                logoutReason = '${reason || 'MANUAL'}', 
                status = 'PASSIVE', 
                minutesActive = ${minutesActive}
            WHERE id = '${activeLogId}'
          `);
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout log error:", error);
    return NextResponse.json({ error: "Failed to log logout" }, { status: 500 });
  }
}
