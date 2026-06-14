import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Kendi session'ımız haricindeki tüm aktif sessionları getir (Prisma $queryRaw veya ORM ile)
    const activeSessions: any[] = await prisma.$queryRaw`
      SELECT t.name as tenantName, COUNT(s.id) as activeCount 
      FROM SessionLog s 
      LEFT JOIN Tenant t ON s.tenantId = t.id 
      WHERE s.status = 'ACTIVE' AND s.id != ${session.user.sessionLogId}
      GROUP BY t.id, t.name
    `;

    const mapped = activeSessions.map(s => ({
      tenantName: s.tenantName || 'Sistem Geneli',
      activeCount: Number(s.activeCount)
    }));

    return NextResponse.json({ activeSessions: mapped });
  } catch (error) {
    console.error("Kill switch stats error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const targetTenantId = body.targetTenantId;

    if (targetTenantId) {
      // Izole et (Sadece o sirketin aktifligini kaldir ve oturumlarini kapat)
      await prisma.tenant.update({ where: { id: targetTenantId }, data: { isActive: false } });
      await prisma.$queryRaw`UPDATE SessionLog SET status = 'PASSIVE' WHERE tenantId = ${targetTenantId}`;
      
      await prisma.systemLog.create({
        data: {
          userId: session.user.id,
          tenantId: targetTenantId,
          type: 'AUDIT',
          level: 'CRITICAL',
          data: JSON.stringify({ action: "TENANT_ISOLATED", description: "Sirket donduruldu." }),
          sessionId: session.user.sessionLogId
        }
      });
      return NextResponse.json({ success: true, message: "Tenant izole edildi" });
    } else {
      // Global Kill Switch
      await prisma.$queryRaw`UPDATE SessionLog SET status = 'PASSIVE' WHERE status = 'ACTIVE' AND id != ${session.user.sessionLogId}`;
      return NextResponse.json({ success: true, message: "Global kill switch aktif" });
    }
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}