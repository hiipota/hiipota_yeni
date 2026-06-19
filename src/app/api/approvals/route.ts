
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function parsePermissions(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((p): p is string => typeof p === "string");
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function emptyPayload() {
  return {
    pending: [],
    history: [],
    standardReasons: [],
    workloadStats: { totalPending: 0, isOverloaded: false, recommendation: null },
    stats: { pendingCount: 0, criticalCount: 0, historyCount: 0 },
  };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = session.user as {
      id: string;
      role: string;
      tenantId?: string | null;
      permissions?: unknown;
    };
    const tenantId = user.tenantId;

    const userPermissions = parsePermissions(user.permissions);

    const isSuperAdmin = user.role === "SUPER_ADMIN";
    const isCompanyAdmin = user.role === "COMPANY_ADMIN";
    const hasPermission = (p: string) =>
      isSuperAdmin || isCompanyAdmin || userPermissions.includes(p);

    if (!tenantId && !isSuperAdmin) {
      return NextResponse.json(emptyPayload());
    }

    if (isSuperAdmin && !tenantId) {
      return NextResponse.json(emptyPayload());
    }

    const canApproveLeaves =
      hasPermission("leave.approve") ||
      hasPermission("LEAVE_APPROVE_1") ||
      hasPermission("LEAVE_APPROVE_2");
    const canApproveExpenses =
      hasPermission("expense.approve") ||
      hasPermission("EXPENSE_APPROVE_1") ||
      hasPermission("EXPENSE_APPROVE_2");
    const canApproveOvertime =
      hasPermission("overtime.approve") ||
      hasPermission("OVERTIME_APPROVE") ||
      hasPermission("LEAVE_APPROVE_1") ||
      hasPermission("EXPENSE_APPROVE_1");

    const currentEmployee = tenantId
      ? await prisma.employee.findFirst({
          where: { userId: user.id, tenantId },
        })
      : null;

    if (!currentEmployee && !isCompanyAdmin && !isSuperAdmin) {
      return NextResponse.json(emptyPayload());
    }

    const scopedTenantId = tenantId!;

    const pendingLeaves = canApproveLeaves
      ? await prisma.leaveApproval.findMany({
          where: {
            approverId: currentEmployee?.id || "admin-view",
            status: "PENDING",
            tenantId: scopedTenantId,
          },
          include: {
            leaveRequest: {
              include: {
                employee: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    photoUrl: true,
                    department: true,
                  },
                },
                leaveType: true,
              },
            },
          },
        })
      : [];

    const leavesWithClashes = await Promise.all(
      pendingLeaves.map(async (l) => {
        const department = l.leaveRequest.employee?.department;
        let clashCount = 0;
        if (department) {
          clashCount = await prisma.leaveRequest.count({
            where: {
              tenantId: scopedTenantId,
              status: "APPROVED",
              employee: { department },
              id: { not: l.leaveRequestId },
              OR: [
                {
                  startDate: { lte: l.leaveRequest.endDate },
                  endDate: { gte: l.leaveRequest.startDate },
                },
              ],
            },
          });
        }
        return { ...l, clashCount };
      })
    );

    const pendingExpenses = canApproveExpenses
      ? await prisma.expense.findMany({
          where: {
            status: "PENDING",
            tenantId: scopedTenantId,
            employee:
              user.role === "COMPANY_ADMIN" ? {} : { reportingManagerId: currentEmployee?.id },
          },
          include: {
            employee: {
              select: { firstName: true, lastName: true, photoUrl: true, department: true },
            },
          },
        })
      : [];

    const pendingOvertime = canApproveOvertime
      ? await prisma.overtimePreApproval.findMany({
          where: {
            status: "PENDING",
            tenantId: scopedTenantId,
            ...(user.role === "COMPANY_ADMIN"
              ? {}
              : currentEmployee?.id
                ? { approverId: currentEmployee.id }
                : { approverId: "__none__" }),
          },
          include: {
            employee: {
              select: { firstName: true, lastName: true, photoUrl: true, department: true },
            },
          },
        })
      : [];

    const pendingWorkflows = await prisma.workflowStepInstance.findMany({
      where: {
        status: "PENDING_APPROVAL",
        assignees: {
          some: { userId: user.id },
        },
        workflowInstance: { tenantId: scopedTenantId },
      },
      include: {
        workflowInstance: {
          include: {
            employee: {
              select: { firstName: true, lastName: true, photoUrl: true, department: true },
            },
            workflowTemplate: true,
          },
        },
        stepTemplate: true,
      },
    });

    const fallbackPerson = {
      firstName: "—",
      lastName: "",
      photoUrl: undefined as string | undefined,
      department: undefined as string | undefined,
    };

    const aggregate = [
      ...leavesWithClashes.map((l) => ({
        id: l.id,
        requestId: l.leaveRequestId,
        type: "LEAVE" as const,
        title: "İzin Talebi",
        subtitle: `${l.leaveRequest.leaveType?.name || "İzin"} - ${l.leaveRequest.workingDays ?? 0} Gün`,
        requester: l.leaveRequest.employee || fallbackPerson,
        date: l.leaveRequest.createdAt,
        startDate: l.leaveRequest.startDate,
        endDate: l.leaveRequest.endDate,
        amount: null,
        description: l.leaveRequest.reason,
        isCritical: l.leaveRequest.isCritical,
        priority: l.leaveRequest.isCritical ? ("HIGH" as const) : ("NORMAL" as const),
        clashCount: l.clashCount,
      })),
      ...pendingExpenses.map((e) => {
        let isOcrMismatch = false;
        try {
          if (e.ocrData) {
            const ocr = JSON.parse(e.ocrData);
            if (ocr.totalAmount && Math.abs(ocr.totalAmount - e.amount) > 0.01) {
              isOcrMismatch = true;
            }
          }
        } catch {
          /* ignore */
        }

        return {
          id: e.id,
          requestId: e.id,
          type: "EXPENSE" as const,
          title: "Masraf Talebi",
          subtitle: `${e.category} - ${e.amount} ${e.currency}`,
          requester: e.employee || fallbackPerson,
          date: e.createdAt,
          amount: e.amount,
          currency: e.currency,
          description: e.title,
          isCritical: e.isCritical,
          priority: e.isCritical ? ("HIGH" as const) : ("NORMAL" as const),
          isOcrMismatch,
        };
      }),
      ...pendingOvertime.map((o) => ({
        id: o.id,
        requestId: o.id,
        type: "OVERTIME" as const,
        title: "Fazla Mesai Talebi",
        subtitle: `${o.plannedHours} Saat - ${new Date(o.requestedDate).toLocaleDateString("tr-TR")}`,
        requester: o.employee || fallbackPerson,
        date: o.createdAt,
        amount: o.plannedHours,
        description: o.reason,
        isCritical: o.isCritical,
        priority: o.isCritical ? ("HIGH" as const) : ("NORMAL" as const),
      })),
      ...pendingWorkflows.map((w) => ({
        id: w.id,
        requestId: w.workflowInstanceId,
        type: "WORKFLOW" as const,
        title: "Süreç Onayı",
        subtitle: `${w.workflowInstance.workflowTemplate?.name || "Süreç"} - ${w.stepTemplate?.questionText || ""}`,
        requester: w.workflowInstance.employee || fallbackPerson,
        date: w.createdAt,
        description: w.stepTemplate?.approverDescription,
        isCritical: false,
        priority: "NORMAL" as const,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const workloadStats = {
      totalPending: aggregate.length,
      isOverloaded: aggregate.length > 10,
      recommendation:
        aggregate.length > 15
          ? "Yüksek onay yükü tespit edildi. Vekalet sistemini kullanmayı düşünebilirsiniz."
          : null,
    };

    const [historyLeaves, historyExpenses, historyOvertime] = await Promise.all([
      canApproveLeaves
        ? prisma.leaveApproval.findMany({
            where: {
              approverId: currentEmployee?.id || "admin-view",
              status: { in: ["APPROVED", "REJECTED"] },
              tenantId: scopedTenantId,
            },
            include: {
              leaveRequest: {
                include: {
                  employee: {
                    select: { firstName: true, lastName: true, photoUrl: true, department: true },
                  },
                  leaveType: true,
                },
              },
            },
            take: 50,
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
      canApproveExpenses
        ? prisma.expense.findMany({
            where: {
              status: { in: ["APPROVED", "REJECTED"] },
              tenantId: scopedTenantId,
              employee:
                user.role === "COMPANY_ADMIN" ? {} : { reportingManagerId: currentEmployee?.id },
            },
            include: {
              employee: {
                select: { firstName: true, lastName: true, photoUrl: true, department: true },
              },
            },
            take: 50,
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
      canApproveOvertime
        ? prisma.overtimePreApproval.findMany({
            where: {
              status: { in: ["APPROVED", "REJECTED"] },
              tenantId: scopedTenantId,
              ...(user.role === "COMPANY_ADMIN"
                ? {}
                : currentEmployee?.id
                  ? { approverId: currentEmployee.id }
                  : { approverId: "__none__" }),
            },
            include: {
              employee: {
                select: { firstName: true, lastName: true, photoUrl: true, department: true },
              },
            },
            take: 50,
            orderBy: { updatedAt: "desc" },
          })
        : Promise.resolve([]),
    ]);

    const history = [
      ...historyLeaves.map((l) => ({
        id: l.id,
        requestId: l.leaveRequestId,
        type: "LEAVE",
        title: "İzin Talebi",
        subtitle: l.leaveRequest.leaveType?.name || "İzin",
        requester: l.leaveRequest.employee || fallbackPerson,
        date: l.updatedAt,
        status: l.status,
        description: l.note,
      })),
      ...historyExpenses.map((e) => ({
        id: e.id,
        requestId: e.id,
        type: "EXPENSE",
        title: "Masraf Talebi",
        subtitle: `${e.category} - ${e.amount} ${e.currency}`,
        requester: e.employee || fallbackPerson,
        date: e.updatedAt,
        status: e.status,
        amount: e.amount,
        currency: e.currency,
      })),
      ...historyOvertime.map((o) => ({
        id: o.id,
        requestId: o.id,
        type: "OVERTIME",
        title: "Fazla Mesai Talebi",
        subtitle: `${o.plannedHours} Saat`,
        requester: o.employee || fallbackPerson,
        date: o.updatedAt,
        status: o.status,
      })),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const standardReasons = await prisma.standardRejectionReason.findMany({
      where: {
        OR: [{ tenantId: null }, { tenantId: scopedTenantId }],
      },
    });

    return NextResponse.json({
      pending: aggregate,
      history,
      standardReasons,
      workloadStats,
      stats: {
        pendingCount: aggregate.length,
        criticalCount: aggregate.filter((a) => a.isCritical).length,
        historyCount: history.length,
      },
    });
  } catch (error) {
    console.error("GET /api/approvals error:", error);
    return NextResponse.json({ error: "Onay verileri yüklenemedi" }, { status: 500 });
  }
}
