import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveTenantId } from "@/lib/leave-auth";
import { sendLeaveMail } from "@/lib/leave-mail";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    const tenantId = resolveTenantId(session, req);
    if (!tenantId || !session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const body = await req.json();
    const cancelReason = body.reason ?? body.cancellationReason ?? "";

    const request = await prisma.leaveRequest.findFirst({
      where: { id, tenantId },
      include: {
        employee: true,
        leaveType: true,
        approvals: { where: { status: "PENDING" }, include: { approver: true } },
      },
    });

    if (!request) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const config = await prisma.leaveConfig.findUnique({ where: { tenantId } });
    const now = new Date();

    if (request.startDate < now && config?.pastMonthLock) {
      const isPastMonth =
        request.startDate.getMonth() !== now.getMonth() ||
        request.startDate.getFullYear() !== now.getFullYear();
      if (isPastMonth) {
        return NextResponse.json({ error: "Geçmiş aya ait izinler iptal edilemez." }, { status: 400 });
      }
    }

    if (request.startDate < now && !config?.allowPastLeaveCancellation) {
      return NextResponse.json({ error: "Geçmiş izin iptaline sistemde izin verilmiyor." }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } });
    const companyName = tenant?.name ?? "Şirket";
    const employeeName = `${request.employee.firstName} ${request.employee.lastName}`;

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status: "CANCELLED",
        cancellationReason: cancelReason || null,
        cancelledAt: new Date(),
        cancelledBy: session.user.id,
      },
    });

    if (request.leaveTypeCode === "ANNUAL_PAID" && request.status === "PENDING") {
      const year = new Date(request.startDate).getFullYear();
      const balance = await prisma.leaveBalance.findUnique({
        where: {
          tenantId_employeeId_leaveTypeCode_year: {
            tenantId,
            employeeId: request.employeeId,
            leaveTypeCode: request.leaveTypeCode,
            year,
          },
        },
      });
      if (balance && balance.pendingDays >= request.workingDays) {
        await prisma.leaveBalance.update({
          where: { id: balance.id },
          data: { pendingDays: { decrement: request.workingDays } },
        });
      }
    }

    const mailVars = {
      employee_name: employeeName,
      leave_type: request.leaveType.name,
      start_date: new Date(request.startDate).toLocaleDateString("tr-TR"),
      end_date: new Date(request.endDate).toLocaleDateString("tr-TR"),
      total_days: String(request.workingDays),
      company_name: companyName,
      cancellation_reason: cancelReason || "Belirtilmedi",
      additional_notes: "",
    };

    if (request.employee.email) {
      await sendLeaveMail(tenantId, "REQUEST_CANCELLED", request.employee.email, mailVars, {
        leaveRequestId: request.id,
      });
    }

    for (const approval of request.approvals) {
      if (approval.approver?.email) {
        await sendLeaveMail(
          tenantId,
          "REQUEST_CANCELLED",
          approval.approver.email,
          {
            ...mailVars,
            manager_name: `${approval.approver.firstName} ${approval.approver.lastName}`,
            additional_notes: `${employeeName} adlı personelin bekleyen izin talebi iptal edilmiştir.`,
          },
          { leaveRequestId: request.id }
        );
      }
    }

    await prisma.leaveAuditLog.create({
      data: {
        tenantId,
        leaveRequestId: id,
        action: "CANCELLED",
        actorId: session.user.id,
        actorRole: session.user.role,
        details: JSON.stringify({ reason: cancelReason }),
      },
    });

    return NextResponse.json({ message: "İzin iptal edildi.", request: updated });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Sunucu hatası";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
