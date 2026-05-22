import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ taskCount: 0 });

    const tenantId = session.user.tenantId;
    const userId = session.user.id;
    const role = session.user.role;

    if (!tenantId) return NextResponse.json({ taskCount: 0 });

    // Eğer Admin ise her zaman görebilsin
    if (["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(role)) {
      return NextResponse.json({ taskCount: 1 }); // Her zaman göster
    }

    // Personel (EMPLOYEE) için görev kontrolü
    const [assignedTasks, myWorkflows] = await Promise.all([
      // 1. Kullanıcıya atanmış (Approver veya Executor olarak) bekleyen adımlar
      prisma.stepAssignee.count({
        where: {
          userId,
          stepInstance: {
            status: { in: ["PENDING_APPROVAL", "IN_PROGRESS"] },
            workflowInstance: { tenantId }
          }
        }
      }),
      // 2. Kullanıcının kendi onboarding/offboarding süreci
      prisma.workflowInstance.count({
        where: {
          tenantId,
          employee: { email: session.user.email! },
          status: { in: ["PENDING", "IN_PROGRESS"] }
        }
      })
    ]);

    return NextResponse.json({ taskCount: assignedTasks + myWorkflows });
  } catch (error) {
    console.error("[GET /api/movements/my-status]", error);
    return NextResponse.json({ taskCount: 0 });
  }
}
