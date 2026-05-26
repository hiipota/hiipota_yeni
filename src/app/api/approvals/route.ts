
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = session.user as any;
  const tenantId = user.tenantId;

  const userPermissions = user.permissions 
    ? (typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions) 
    : [];

  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const isCompanyAdmin = user.role === "COMPANY_ADMIN";
  const hasPermission = (p: string) => isSuperAdmin || isCompanyAdmin || userPermissions.includes(p);

  const canApproveLeaves = hasPermission("leave.approve") || hasPermission("LEAVE_APPROVE_1") || hasPermission("LEAVE_APPROVE_2");
  const canApproveExpenses = hasPermission("expense.approve") || hasPermission("EXPENSE_APPROVE_1") || hasPermission("EXPENSE_APPROVE_2");
  const canApproveOvertime = hasPermission("overtime.approve") || hasPermission("OVERTIME_APPROVE") || hasPermission("LEAVE_APPROVE_1") || hasPermission("EXPENSE_APPROVE_1");

  // Find the employee record for the current user
  const currentEmployee = await prisma.employee.findFirst({
    where: { userId: user.id, tenantId },
  });

  if (!currentEmployee && user.role !== 'COMPANY_ADMIN' && user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ 
      pending: [], 
      history: [],
      stats: { pendingCount: 0 } 
    });
  }

  // 1. Leave Approvals
  const pendingLeaves = canApproveLeaves ? await prisma.leaveApproval.findMany({
    where: {
      approverId: currentEmployee?.id || "admin-view",
      status: "PENDING",
      tenantId
    },
    include: {
      leaveRequest: {
        include: {
          employee: {
            select: { id: true, firstName: true, lastName: true, photoUrl: true, department: true }
          },
          leaveType: true
        }
      }
    }
  }) : [];

  // Calculate clashes for each leave request
  const leavesWithClashes = await Promise.all(pendingLeaves.map(async (l) => {
    const clashCount = await prisma.leaveRequest.count({
      where: {
        tenantId,
        status: 'APPROVED',
        employee: { department: l.leaveRequest.employee.department },
        id: { not: l.leaveRequestId },
        OR: [
          { startDate: { lte: l.leaveRequest.endDate }, endDate: { gte: l.leaveRequest.startDate } }
        ]
      }
    });
    return { ...l, clashCount };
  }));

  // 2. Expenses
  const pendingExpenses = canApproveExpenses ? await prisma.expense.findMany({
    where: {
      status: "PENDING",
      tenantId,
      employee: user.role === 'COMPANY_ADMIN' ? {} : { reportingManagerId: currentEmployee?.id }
    },
    include: {
      employee: {
        select: { firstName: true, lastName: true, photoUrl: true, department: true }
      }
    }
  }) : [];

  // 3. Overtime
  const pendingOvertime = canApproveOvertime ? await prisma.overtimePreApproval.findMany({
    where: {
      status: "PENDING",
      tenantId,
      approverId: user.role === 'COMPANY_ADMIN' ? undefined : currentEmployee?.id
    },
    include: {
      employee: {
        select: { firstName: true, lastName: true, photoUrl: true, department: true }
      }
    }
  }) : [];

  // 4. Workflow Steps
  const pendingWorkflows = await prisma.workflowStepInstance.findMany({
    where: {
      status: "PENDING_APPROVAL",
      assignees: {
        some: { userId: user.id }
      },
      workflowInstance: { tenantId }
    },
    include: {
      workflowInstance: {
        include: {
          employee: {
            select: { firstName: true, lastName: true, photoUrl: true, department: true }
          },
          workflowTemplate: true
        }
      },
      stepTemplate: true
    }
  });

  // Aggregate into a common format
  const aggregate = [
    ...leavesWithClashes.map(l => ({
      id: l.id,
      requestId: l.leaveRequestId,
      type: "LEAVE",
      title: "İzin Talebi",
      subtitle: `${l.leaveRequest.leaveType.name} - ${l.leaveRequest.workingDays} Gün`,
      requester: l.leaveRequest.employee,
      date: l.leaveRequest.createdAt,
      startDate: l.leaveRequest.startDate,
      endDate: l.leaveRequest.endDate,
      amount: null,
      description: l.leaveRequest.reason,
      isCritical: l.leaveRequest.isCritical,
      priority: l.leaveRequest.isCritical ? "HIGH" : "NORMAL",
      clashCount: l.clashCount
    })),
    ...pendingExpenses.map(e => {
      let isOcrMismatch = false;
      try {
        if (e.ocrData) {
          const ocr = JSON.parse(e.ocrData);
          if (ocr.totalAmount && Math.abs(ocr.totalAmount - e.amount) > 0.01) {
            isOcrMismatch = true;
          }
        }
      } catch (err) {}

      return {
        id: e.id,
        requestId: e.id,
        type: "EXPENSE",
        title: "Masraf Talebi",
        subtitle: `${e.category} - ${e.amount} ${e.currency}`,
        requester: e.employee,
        date: e.createdAt,
        amount: e.amount,
        currency: e.currency,
        description: e.title,
        isCritical: e.isCritical,
        priority: e.isCritical ? "HIGH" : "NORMAL",
        isOcrMismatch
      };
    }),
    ...pendingOvertime.map(o => ({
      id: o.id,
      requestId: o.id,
      type: "OVERTIME",
      title: "Fazla Mesai Talebi",
      subtitle: `${o.plannedHours} Saat - ${new Date(o.requestedDate).toLocaleDateString('tr-TR')}`,
      requester: o.employee,
      date: o.createdAt,
      amount: o.plannedHours,
      description: o.reason,
      isCritical: o.isCritical,
      priority: o.isCritical ? "HIGH" : "NORMAL"
    })),
    ...pendingWorkflows.map(w => ({
      id: w.id,
      requestId: w.workflowInstanceId,
      type: "WORKFLOW",
      title: "Süreç Onayı",
      subtitle: `${w.workflowInstance.workflowTemplate.name} - ${w.stepTemplate.questionText}`,
      requester: w.workflowInstance.employee,
      date: w.createdAt,
      description: w.stepTemplate.approverDescription,
      isCritical: false,
      priority: "NORMAL"
    }))
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  // Workload Stats
  const workloadStats = {
    totalPending: aggregate.length,
    isOverloaded: aggregate.length > 10,
    recommendation: aggregate.length > 15 ? "Yüksek onay yükü tespit edildi. Vekalet sistemini kullanmayı düşünebilirsiniz." : null
  };

  // 5. History (Approved or Rejected)
  const [historyLeaves, historyExpenses, historyOvertime] = await Promise.all([
    canApproveLeaves ? prisma.leaveApproval.findMany({
      where: {
        approverId: currentEmployee?.id || "admin-view",
        status: { in: ["APPROVED", "REJECTED"] },
        tenantId
      },
      include: {
        leaveRequest: {
          include: {
            employee: { select: { firstName: true, lastName: true, photoUrl: true, department: true } },
            leaveType: true
          }
        }
      },
      take: 50,
      orderBy: { updatedAt: "desc" }
    }) : Promise.resolve([]),
    canApproveExpenses ? prisma.expense.findMany({
      where: {
        status: { in: ["APPROVED", "REJECTED"] },
        tenantId,
        employee: user.role === 'COMPANY_ADMIN' ? {} : { reportingManagerId: currentEmployee?.id }
      },
      include: {
        employee: { select: { firstName: true, lastName: true, photoUrl: true, department: true } }
      },
      take: 50,
      orderBy: { updatedAt: "desc" }
    }) : Promise.resolve([]),
    canApproveOvertime ? prisma.overtimePreApproval.findMany({
      where: {
        status: { in: ["APPROVED", "REJECTED"] },
        tenantId,
        approverId: user.role === 'COMPANY_ADMIN' ? undefined : currentEmployee?.id
      },
      include: {
        employee: { select: { firstName: true, lastName: true, photoUrl: true, department: true } }
      },
      take: 50,
      orderBy: { updatedAt: "desc" }
    }) : Promise.resolve([])
  ]);

  const history = [
    ...historyLeaves.map(l => ({
      id: l.id,
      requestId: l.leaveRequestId,
      type: "LEAVE",
      title: "İzin Talebi",
      subtitle: `${l.leaveRequest.leaveType.name}`,
      requester: l.leaveRequest.employee,
      date: l.updatedAt,
      status: l.status,
      description: l.note
    })),
    ...historyExpenses.map(e => ({
      id: e.id,
      requestId: e.id,
      type: "EXPENSE",
      title: "Masraf Talebi",
      subtitle: `${e.category} - ${e.amount} ${e.currency}`,
      requester: e.employee,
      date: e.updatedAt,
      status: e.status,
      amount: e.amount,
      currency: e.currency
    })),
    ...historyOvertime.map(o => ({
      id: o.id,
      requestId: o.id,
      type: "OVERTIME",
      title: "Fazla Mesai Talebi",
      subtitle: `${o.plannedHours} Saat`,
      requester: o.employee,
      date: o.updatedAt,
      status: o.status
    }))
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  // Rejection reasons
  const standardReasons = await prisma.standardRejectionReason.findMany({
    where: {
      OR: [
        { tenantId: null },
        { tenantId }
      ]
    }
  });

  return NextResponse.json({
    pending: aggregate,
    history,
    standardReasons,
    workloadStats,
    stats: {
      pendingCount: aggregate.length,
      criticalCount: aggregate.filter(a => a.isCritical).length,
      historyCount: history.length
    }
  });
}
