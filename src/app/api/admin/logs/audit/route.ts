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

    const logs = await prisma.systemLog.findMany({
      where: { type: 'AUDIT' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        tenant: { select: { name: true } },
        user: { select: { firstName: true, lastName: true, email: true } }
      }
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
