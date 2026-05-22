import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import os from "os";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim. Sadece Süper Adminler bu bilgiye erişebilir." }, { status: 403 });
  }

  try {
    // Veritabanı bağlantısını test et ve istatistikleri al
    const [tenantCount, userCount, employeeCount] = await Promise.all([
      prisma.tenant.count(),
      prisma.user.count(),
      prisma.employee.count(),
    ]);

    // Sistem bilgilerini topla
    const systemInfo = {
      database: {
        status: "CONNECTED",
        tenants: tenantCount,
        users: userCount,
        employees: employeeCount,
      },
      runtime: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        uptime: Math.floor(process.uptime()),
        memory: {
          rss: Math.round(process.memoryUsage().rss / 1024 / 1024) + " MB",
          heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) + " MB",
          heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + " MB",
        }
      },
      os: {
        hostname: os.hostname(),
        loadAvg: os.loadavg(),
        freeMem: Math.round(os.freemem() / 1024 / 1024) + " MB",
        totalMem: Math.round(os.totalmem() / 1024 / 1024) + " MB",
      },
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    };

    return NextResponse.json(systemInfo);
  } catch (error) {
    console.error("System Info API Error:", error);
    return NextResponse.json({ 
      database: { status: "DISCONNECTED", error: String(error) },
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
