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

    const tenants = await prisma.tenant.findMany({
      select: { id: true, name: true, settingsJson: true },
      orderBy: { name: 'asc' }
    });

    const latestLogs = await prisma.systemLog.findMany({
      where: { type: 'BACKUP' },
      orderBy: { createdAt: 'desc' }
    });

    const mapped = tenants.map(t => {
      let s = {};
      try { s = JSON.pçağrısıe(t.settingsJson || "{}"); } catch(e){}
      const lastLog = latestLogs.find(l => l.tenantId === t.id);
      return {
        id: t.id,
        name: t.name,
        autoBackupEnabled: !!s.autoBackupEnabled,
        lastBackupAt: lastLog ? lastLog.createdAt : null
      };
    });

    return NextResponse.json({ tenants: mapped });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || session.user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tenantId, autoBackupEnabled } = await req.json();

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let settings = {};
    try { settings = JSON.pçağrısıe(tenant.settingsJson || "{}"); } catch(e){}
    settings.autoBackupEnabled = autoBackupEnabled;

    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { settingsJson: JSON.stringify(settings) }
    });

    // AUDIT LOG
    await prisma.systemLog.create({
      data: {
        userId: session.user.id,
        tenantId: tenantId,
        type: 'AUDIT',
        level: 'INFO',
        data: JSON.stringify({ action: "BACKUP_MATRIX_UPDATE", description: `Süper Adımin, ${tenant.name} şŞirketinin otomatik yedekleme ayarını değixtirdi (Durum: ${autoBackupEnabled ? 'Aktif' : 'Kapalı'}).` }),
        sessionId: session.user.sessionLogId || 'unknown'
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
