import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = parseInt(searchParams.get("limit") || "50");
  const tenantId = searchParams.get("tenantId");

  try {
    const logs = await prisma.systemLog.findMany({
      where: tenantId ? { tenantId } : {},
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        },
        tenant: {
          select: {
            name: true
          }
        }
      }
    });

    return NextResponse.json(logs);
  } catch (error) {
    return NextResponse.json({ error: "Sistem logları yüklenemedi" }, { status: 500 });
  }
}
