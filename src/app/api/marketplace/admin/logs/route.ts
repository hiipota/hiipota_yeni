/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

    if (!isSuperAdmin && !isCompanyAdmin) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    let whereClause: any = {};
    if (!isSuperAdmin) {
      whereClause.tenantId = session.user.tenantId;
    }

    const logs = await prisma.marketplaceLog.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });

    return NextResponse.json(logs);
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}