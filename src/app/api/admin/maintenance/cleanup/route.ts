import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";

/** POST /api/admin/maintenance/cleanup */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { days = 30, type = "DEBUG" } = await req.json();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    // Silinecek kayıt sayısını hesapla
    const count = await prisma.systemLog.count({
      where: {
        type: type,
        createdAt: { lt: cutoffDate }
      }
    });

    // Temizle
    const deleted = await prisma.systemLog.deleteMany({
      where: {
        type: type,
        createdAt: { lt: cutoffDate }
      }
    });

    await logSystem({
      tenantId: "system",
      userId: session.user.id,
      type: "AUDIT",
      level: "BASIC",
      data: { 
        action: "LOG_CLEANUP", 
        typeDeleted: type, 
        olderThanDays: days, 
        count: deleted.count 
      }
    });

    return NextResponse.json({ 
      success: true, 
      message: `${deleted.count} adet ${type} logu temizlendi.`,
      deletedCount: deleted.count
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
