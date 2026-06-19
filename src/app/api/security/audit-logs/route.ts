import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const tenantId = session.user.tenantId;

    if (!isSuperAdmin && !tenantId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const where = isSuperAdmin ? {} : { tenantId };

    const logs = await prisma.systemAuditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        tenant: { select: { name: true } }
      }
    });

    return NextResponse.json(logs);
  } catch (err: any) {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
