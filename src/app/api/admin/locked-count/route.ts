import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = session.user.tenantId;

  const where: any = {
    lockedUntil: { gt: new Date() }
  };

  if (!isSuperAdmin) {
    where.tenantId = tenantId;
  }

  const count = await prisma.user.count({ where });

  return NextResponse.json({ count });
}
