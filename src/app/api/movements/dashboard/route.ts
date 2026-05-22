import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const tenantFilter: any = isSuperAdmin ? {} : { tenantId: session.user.tenantId! };

    // Yetki Kontrolü: EMPLOYEE sadece kendi dahil olduğu süreçleri görebilir
    if (session.user.role === "EMPLOYEE") {
      tenantFilter.OR = [
        { employee: { email: session.user.email! } },
        { stepInstances: { some: { assignees: { some: { userId: session.user.id } } } } }
      ];
    }

    const [
      activeWorkflowsCount,
      completedCount,
      pendingStepsCount,
      activeWorkflowsList
    ] = await Promise.all([
      prisma.workflowInstance.count({ where: { ...tenantFilter, status: { in: ["PENDING", "IN_PROGRESS"] } } }),
      prisma.workflowInstance.count({ where: { ...tenantFilter, status: "COMPLETED" } }),
      prisma.workflowStepInstance.count({ 
        where: { 
          workflowInstance: { ...tenantFilter }, 
          status: { in: ["PENDING_APPROVAL", "APPROVED", "IN_PROGRESS"] } 
        } 
      }),
      prisma.workflowInstance.findMany({
        where: { ...tenantFilter, status: { in: ["PENDING", "IN_PROGRESS"] } },
        include: {
          employee: { select: { firstName: true, lastName: true, department: true } },
          workflowTemplate: { select: { name: true, type: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 10
      })
    ]);

    // Delayed count mock (e.g., older than 48 hours)
    const delayedDate = new Date();
    delayedDate.setHours(delayedDate.getHours() - 48);
    const delayedCount = await prisma.workflowStepInstance.count({
      where: {
        workflowInstance: { ...tenantFilter },
        status: { in: ["PENDING_APPROVAL", "APPROVED", "IN_PROGRESS"] },
        createdAt: { lt: delayedDate }
      }
    });

    return NextResponse.json({
      stats: {
        activeWorkflows: activeWorkflowsCount,
        completedCount,
        pendingCount: pendingStepsCount,
        delayedCount
      },
      activeWorkflows: activeWorkflowsList
    });
  } catch (error: any) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
