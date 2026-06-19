import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { resolveTenantId } from "@/lib/leave-auth";
import { calculateRequiredDays } from "@/lib/leave-calculator";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { startDate, endDate, leaveTypeId } = body;

    if (!startDate || !endDate || !leaveTypeId) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    const employee = await prisma.employee.findFirst({ where: { email: session?.user?.email ?? "", tenantId } });
    const requiredDays = await calculateRequiredDays(start, end, tenantId, leaveTypeId, employee?.id);

    return NextResponse.json({ requiredDays });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
