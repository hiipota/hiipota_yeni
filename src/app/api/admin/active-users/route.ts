import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";
import { isTenantAdmin } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !isTenantAdmin(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isSuperAdminUser = session.user.role === "SUPER_ADMIN";
  const tenantId = (session.user as any).tenantId;

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = searchParams.get("limit") === "all" ? 1000 : parseInt(searchParams.get("limit") || "50");
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const filterTenantId = searchParams.get("tenantId");

  const effectiveTenantId = !isSuperAdminUser
    ? tenantId
    : (filterTenantId || null);
  const tenantClause = effectiveTenantId ? `tenantId = '${effectiveTenantId}'` : "1=1";

  try {
    const spectate = searchParams.get("spectate");
    if (spectate) {
      // Spectate logic - enforce tenant check
      const sessionLog = await prisma.$queryRawUnsafe(`SELECT tenantId FROM SessionLog WHERE id = '${spectate}'`) as any[];
      if (!isSuperAdminUser && sessionLog[0]?.tenantId !== tenantId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const logs = await prisma.systemLog.findMany({
        where: { sessionId: spectate },
        orderBy: { createdAt: 'desc' },
        take: 10
      });
      return NextResponse.json({ logs });
    }

    const now = new Date();
    
    if (type === "full") {
      const logs = await prisma.$queryRawUnsafe(`
        SELECT sl.*, t.name as tenantName
        FROM SessionLog sl
        LEFT JOIN Tenant t ON sl.tenantId = t.id
        WHERE ${effectiveTenantId ? `sl.tenantId = '${effectiveTenantId}'` : "1=1"}
        ORDER BY sl.status ASC, sl.lastSeenAt DESC
        LIMIT 500
      `);
      
      const formattedLogs = (logs as any[]).map(l => ({
        ...l,
        tenant: { name: l.tenantName }
      }));

      return NextResponse.json({ logs: formattedLogs });
    }

    const skip = (page - 1) * limit;
    let whereClause = tenantClause;
    if (search) {
      whereClause += ` AND (username LIKE '%${search}%' OR firstName LIKE '%${search}%' OR lastName LIKE '%${search}%' OR ipAddress LIKE '%${search}%')`;
    }
    if (status) {
      whereClause += ` AND status = '${status}'`;
    }

    // Kesin Tekilleştirme Mantığı:
    // Her kullanıcı ve her dakika (17:43 gibi) için sadece TEK BİR satır döner.
    // Öncelik: 1. AKTİF olanlar, 2. En son görülen (En güncel modül bilgisini taşıyan) PASİF olanlar.
    const query = `
      WITH RankedLogs AS (
        SELECT 
          sl.*, t.name as tenantName,
          ROW_NUMBER() OVER (
            PARTITION BY sl.userId, strftime('%Y-%m-%d %H:%M', sl.loginAt) 
            ORDER BY 
              (CASE WHEN sl.status = 'ACTIVE' THEN 0 ELSE 1 END) ASC, 
              sl.lastSeenAt DESC,
              sl.id DESC
          ) as rn
        FROM SessionLog sl
        LEFT JOIN Tenant t ON sl.tenantId = t.id
        WHERE ${whereClause}
      )
      SELECT * FROM RankedLogs 
      WHERE rn = 1 
      ORDER BY status ASC, lastSeenAt DESC
      LIMIT ${limit} OFFSET ${skip}
    `;

    const [logs, totalActive, duplicates] = await Promise.all([
      prisma.$queryRawUnsafe(query),
      prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM SessionLog WHERE status = 'ACTIVE' ${isSuperAdmin ? '' : `AND tenantId = '${tenantId}'`}`),
      prisma.$queryRawUnsafe(`
        SELECT userId, COUNT(*) as count 
        FROM SessionLog 
        WHERE status = 'ACTIVE' ${isSuperAdmin ? '' : `AND tenantId = '${tenantId}'`}
        GROUP BY userId 
        HAVING COUNT(*) > 1
      `)
    ]);

    const activeCount = Number((totalActive as any)[0].count);
    const duplicateMap = (duplicates as any[]).reduce((acc, curr) => {
      acc[curr.userId] = curr.count;
      return acc;
    }, {} as Record<string, number>);

    // Total count for pagination also needs to be deduplicated
    const countRes: any[] = await prisma.$queryRawUnsafe(`
      SELECT COUNT(*) as count FROM (
        SELECT 1 FROM SessionLog WHERE ${whereClause} GROUP BY userId, strftime('%Y-%m-%d %H:%M', loginAt)
      )
    `);
    const count = Number(countRes[0].count);

    return NextResponse.json({
      logs: (logs as any[]).map(l => ({ 
        ...l, 
        tenant: { name: l.tenantName },
        isDuplicate: !!duplicateMap[l.userId],
        location: l.ipAddress?.includes('127.0.0.1') ? 'Yerel Ağ' : 'İstanbul, TR'
      })),
      totalActive: activeCount,
      pagination: {
        page,
        limit,
        total: count,
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error("Active users error:", error);
    return NextResponse.json({ error: "Veritabanı bağlantısı meşgul, lütfen bekleyin..." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id, action, userId, duration } = await req.json();
    
    if (action === "KILL") {
      const logRes: any[] = await prisma.$queryRawUnsafe(`SELECT userId FROM SessionLog WHERE id = '${id}'`);
      if (logRes[0]) {
        await prisma.user.update({
          where: { id: logRes[0].userId },
          data: { lastLogoutAt: new Date() }
        });
      }
      await prisma.$executeRawUnsafe(`UPDATE SessionLog SET status = 'PASSIVE', logoutAt = datetime('now'), logoutReason = 'KILLED_BY_ADMIN' WHERE id = '${id}'`);
      return NextResponse.json({ success: true });
    }

    if (action === "BAN") {
      if (!userId) return NextResponse.json({ error: "User ID required" }, { status: 400 });
      const lockedUntil = new Date(Date.now() + (duration || 60) * 60000);
      await prisma.user.update({
        where: { id: userId },
        data: { lockedUntil }
      });
      // Also kill all active sessions for this user
      await prisma.$executeRawUnsafe(`
        UPDATE SessionLog 
        SET status = 'PASSIVE', logoutAt = datetime('now'), logoutReason = 'BANNED_BY_ADMIN', lastSeenAt = datetime('now')
        WHERE userId = '${userId}' AND status = 'ACTIVE'
      `);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update session" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const all = searchParams.get("all") === "true";

  try {
    // Önce süresi dolmuş aktif oturumları pasife çek ki silinebilsinler (Zaman aşımı kontrolü)
    await prisma.$executeRawUnsafe(`
      UPDATE SessionLog 
      SET status = 'PASSIVE', logoutAt = datetime('now'), logoutReason = 'TIMEOUT_BEFORE_CLEAR'
      WHERE status = 'ACTIVE' AND lastSeenAt < datetime('now', '-5 minutes')
    `);

    const dbPath = path.join(process.cwd(), "prisma", "dev.db");
    const beforeSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    
    // Count before delete for summary
    let countBefore = 0;
    const countRes: any[] = await prisma.$queryRawUnsafe(`SELECT COUNT(*) as count FROM SessionLog WHERE status = 'PASSIVE'`);
    countBefore = Number(countRes[0].count);

    const model = (prisma as any).sessionLog;
    if (all) {
      // Önce bağlı tüm sistem loglarını temizle (SessionLog ile bağlantılı olanları)
      await prisma.$executeRawUnsafe("DELETE FROM SystemLog WHERE sessionId IN (SELECT id FROM SessionLog WHERE status = 'PASSIVE')");
      
      if (model) await model.deleteMany({ where: { status: "PASSIVE" } });
      else await prisma.$executeRawUnsafe("DELETE FROM SessionLog WHERE status = 'PASSIVE'");
    } else if (start && end) {
       // Belirli tarih aralığındaki bağlı sistem loglarını temizle
       await prisma.$executeRawUnsafe(`
         DELETE FROM SystemLog 
         WHERE sessionId IN (SELECT id FROM SessionLog WHERE status = 'PASSIVE' AND loginAt >= '${start}' AND loginAt <= '${end}')
       `);

       if (model) {
         await model.deleteMany({ where: { loginAt: { gte: new Date(start), lte: new Date(end) }, status: "PASSIVE" } });
       } else {
         await prisma.$executeRawUnsafe(`DELETE FROM SessionLog WHERE status = 'PASSIVE' AND loginAt >= '${start}' AND loginAt <= '${end}'`);
       }
    }
    
    // VACUUM to shrink file size (SQLite için dosyayı gerçekten küçültür)
    try {
      await prisma.$executeRawUnsafe("VACUUM");
    } catch (e) {
      console.error("Vacuum error:", e);
    }

    const afterSize = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const clearedMB = ((beforeSize - afterSize) / (1024 * 1024)).toFixed(2);
    
    return NextResponse.json({ 
      success: true, 
      summary: {
        deletedCount: countBefore,
        clearedSize: clearedMB + " MB"
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Failed to delete logs" }, { status: 500 });
  }
}
