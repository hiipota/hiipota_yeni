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

    const { maxFailedAttempts, lockoutDurationMinutes } = await req.json();

    const updated = await prisma.tenant.update({
      where: { id: session.user.tenantId },
      data: {
        maxFailedAttempts: Number(maxFailedAttempts),
        lockoutDurationMinutes: Number(lockoutDurationMinutes)
      }
    });

    return NextResponse.json({ success: true, maxFailedAttempts: updated.maxFailedAttempts, lockoutDurationMinutes: updated.lockoutDurationMinutes });
  } catch (error) {
    console.error("Security settings update failed:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { maxFailedAttempts: true, lockoutDurationMinutes: true }
    });

    return NextResponse.json({ tenant });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
