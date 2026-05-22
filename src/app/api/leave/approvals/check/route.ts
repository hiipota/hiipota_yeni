import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ isApprover: false });

    const tenantId = session.user.tenantId;
    const userEmail = session.user.email;

    if (!tenantId || !userEmail) return NextResponse.json({ isApprover: false });

    const employee = await prisma.employee.findFirst({
      where: { email: userEmail, tenantId }
    });

    if (!employee) return NextResponse.json({ isApprover: false });

    // 1. Herhangi bir personelin onaylayıcısı mı?
    const isAssignedApprover = await prisma.employee.findFirst({
      where: {
        tenantId,
        OR: [
          { leaveApprover1Id: employee.id },
          { leaveApprover2Id: employee.id },
          { firstManagerId: employee.id },
          { reportingManagerId: employee.id },
        ]
      }
    });

    if (isAssignedApprover) return NextResponse.json({ isApprover: true });

    // 2. Daha önce en az bir izin onayladı mı?
    const hasApprovedBefore = await prisma.leaveApproval.findFirst({
      where: {
        tenantId,
        approverId: employee.id,
        status: "APPROVED"
      }
    });

    return NextResponse.json({ isApprover: !!hasApprovedBefore });
  } catch (error) {
    console.error("[GET /api/leave/approvals/check]", error);
    return NextResponse.json({ isApprover: false });
  }
}
