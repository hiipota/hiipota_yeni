import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const dbPath = path.join(process.cwd(), "prisma", "dev.db");
    let dbSize = "0 MB";
    let logSize = "0 MB";
    
    if (fs.existsSync(dbPath)) {
      const stats = fs.statSync(dbPath);
      dbSize = (stats.size / (1024 * 1024)).toFixed(2) + " MB";
      
      try {
        // SQLite dbstat kullanarak tablo bazlı boyut al (Varsa)
        const sizes: any[] = await prisma.$queryRawUnsafe(`
          SELECT SUM(pgsize) as bytes FROM dbstat WHERE name IN ('SessionLog', 'SystemLog')
        `);
        if (sizes[0]?.bytes) {
          logSize = (Number(sizes[0].bytes) / (1024 * 1024)).toFixed(2) + " MB";
        }
      } catch (e) {
        // Fallback: Satır sayısına göre tahmini boyut (Eğer dbstat kapalıysa)
        const [sessionCount, systemCount]: any[] = await Promise.all([
          prisma.$queryRawUnsafe(`SELECT COUNT(*) as c FROM SessionLog`),
          prisma.$queryRawUnsafe(`SELECT COUNT(*) as c FROM SystemLog`)
        ]);
        const totalRows = Number(sessionCount[0].c) + Number(systemCount[0].c);
        logSize = (totalRows * 0.001).toFixed(2) + " MB"; // Her satır ortalama 1KB
      }
    }

    let firstLog: any = null;
    let lastLog: any = null;
    const model = (prisma as any).sessionLog;

    if (model) {
      [firstLog, lastLog] = await Promise.all([
        model.findFirst({ orderBy: { loginAt: 'asc' }, select: { loginAt: true } }),
        model.findFirst({ orderBy: { loginAt: 'desc' }, select: { loginAt: true } })
      ]);
    } else {
      const firstRes: any[] = await prisma.$queryRawUnsafe(`SELECT loginAt FROM SessionLog ORDER BY loginAt ASC LIMIT 1`);
      const lastRes: any[] = await prisma.$queryRawUnsafe(`SELECT loginAt FROM SessionLog ORDER BY loginAt DESC LIMIT 1`);
      firstLog = firstRes[0];
      lastLog = lastRes[0];
    }

    return NextResponse.json({
      dbSize,
      logSize,
      startDate: firstLog?.loginAt || new Date(),
      endDate: lastLog?.loginAt || new Date()
    });
  } catch (error) {
    console.error("System stats error:", error);
    return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
  }
}
