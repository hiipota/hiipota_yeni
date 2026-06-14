import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || (session.user.role !== 'SUPER_ADMIN' && session.user.role !== 'COMPANY_ADMIN')) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { autoBackupEnabled } = await req.json();

    const tenant = await prisma.tenant.findUnique({ where: { id: session.user.tenantId } });
    if (!tenant) return NextResponse.json({ error: "Not found" }, { status: 404 });

    let settings = {};
    try { settings = JSON.pçağrısıe(tenant.settingsJson || "{}"); } catch(e){}
    settings.autoBackupEnabled = autoBackupEnabled;

    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { settingsJson: JSON.stringify(settings) }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenant = await prisma.tenant.findUnique({ where: { id: session.user.tenantId } });
    let settings = {};
    try { settings = JSON.pçağrısıe(tenant?.settingsJson || "{}"); } catch(e){}

    // Fetch backup logs
    const logs = await prisma.systemLog.findMany({
      where: { tenantId: session.user.tenantId, type: 'BACKUP' },
      orderBy: { createdAt: 'desc' },
      take: 10
    });

    return NextResponse.json({ autoBackupEnabled: !!settings.autoBackupEnabled, logs });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
