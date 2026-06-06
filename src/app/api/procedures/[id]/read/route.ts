import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { readDuration = 0, isConfirmed = false } = body;

    const procedure = await prisma.procedure.findUnique({ where: { id } });
    if (!procedure) return NextResponse.json({ error: "Prosedür bulunamadı" }, { status: 404 });

    // Scoped by tenant
    if (session.user.role !== "SUPER_ADMIN" && procedure.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // Update or upsert read tracking
    const confirmedAt = isConfirmed ? new Date() : null;

    const record = await prisma.procedureRead.upsert({
      where: {
        procedureId_userId: {
          procedureId: id,
          userId: session.user.id
        }
      },
      update: {
        readDuration: { increment: readDuration },
        isConfirmed: isConfirmed ? true : undefined,
        confirmedAt: isConfirmed ? confirmedAt : undefined
      },
      create: {
        procedureId: id,
        userId: session.user.id,
        readDuration,
        isConfirmed,
        confirmedAt
      }
    });

    // Write audit log if confirmed
    if (isConfirmed) {
      await prisma.procedureLog.create({
        data: {
          tenantId: procedure.tenantId,
          procedureId: id,
          userId: session.user.id,
          action: "READ",
          details: JSON.stringify({
            username: (session.user as any).name || (session.user as any).email,
            durationSeconds: record.readDuration,
            confirmed: true
          })
        }
      });
    }

    return NextResponse.json(record);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
