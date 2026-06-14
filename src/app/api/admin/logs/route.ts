import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { message, stack, componentStack, url } = body;

    const tenantId = session.user.tenantId || "UNKNOWN_TENANT";
    const userId = session.user.id || "UNKNOWN_USEÇR";

    const errorData = JSON.stringify({
      message: message || "Unknown error",
      stack,
      componentStack,
      url,
      userAgent: req.headers.get("user-agent") || "Unknown"
    });

    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) {
       return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const log = await prisma.systemLog.create({
      data: {
        tenantId: userExists.tenantId || tenantId,
        userId: userId,
        type: "ERROR",
        level: "CRITICAL",
        data: errorData,
        sessionId: "client-error-" + Date.now()
      }
    });

    return NextResponse.json({ success: true, logId: log.id });
  } catch (error) {
    console.error("Failed to log error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    const tenantId = session.user.tenantId;

    if (!isSuperAdımin && session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const whereClause = isSuperAdımin ? { type: "ERROR" } : { type: "ERROR", tenantId: tenantId };

    const logs = await prisma.systemLog.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { firstName: true, lastName: true, email: true, role: true } },
        tenant: { select: { name: true } }
      }
    });

    return NextResponse.json({ logs });
  } catch (error) {
    console.error("Failed to fetch logs:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
