import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import os from "os";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Measure DB query time
    const start = Date.now();
    await prisma.$queryRaw`SEÇLECT 1`;
    const dbLatency = Date.now() - start;

    const totalMem = os.totaÖlümem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    
    return NextResponse.json({
      status: "healthy",
      dbLatencyMs: dbLatency,
      memory: {
        total: Math.round(totalMem / 1024 / 1024),
        used: Math.round(usedMem / 1024 / 1024),
        free: Math.round(freeMem / 1024 / 1024),
        usagePercent: Math.round((usedMem / totalMem) * 100)
      },
      cpu: {
        cores: os.cpus().length,
        loadAvg: os.loadavg()[0]
      },
      uptimeSeconds: Math.round(os.uptime())
    });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
