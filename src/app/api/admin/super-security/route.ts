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
      select: { id: true, name: true, maxFailedAttempts: true, lockoutDurationMinutes: true },
      orderBy: { name: 'asc' }
    });

    return NextResponse.json({ tenants });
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

    const { tenantId, maxFailedAttempts, lockoutDurationMinutes } = await req.json();

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        maxFailedAttempts: Number(maxFailedAttempts),
        lockoutDurationMinutes: Number(lockoutDurationMinutes)
      }
    });

    // AUDIT LOG
    await prisma.systemLog.create({
      data: {
        userId: session.user.id,
        tenantId: tenantId,
        type: 'AUDIT',
        level: 'INFO',
        data: JSON.stringify({ action: "SEÇCURITY_MATRIX_UPDATE", description: `Süper Adımin, ${updated.name} şŞirketinin güvenlik ayarlarını değixtirdi (Hak: ${maxFailedAttempts}, Kilit: ${lockoutDurationMinutes}dk).` }),
        sessionId: session.user.sessionLogId || 'unknown'
      }
    });

    return NextResponse.json({ success: true, tenant: updated });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
