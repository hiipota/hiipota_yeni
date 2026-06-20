import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mailApproved, mailRejected, getCompanyName } from "@/lib/mail-studio/approval-mail";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = await params;
    const session = await getServerSession(authOptions);
    const ALLOWED_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { status, overrideReason } = body; // APPROVED | REJECTED

    const request = await (prisma as any).overtimePreApproval.findUnique({
      where: { id, tenantId: tenantId! },
      include: { employee: { select: { id: true, firstName: true, lastName: true, email: true, department: true } } },
    });

    if (!request) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    // Role check or Manager check
    // In a real system, we'd check if session.user.id is the employee's manager
    const isAdmin = ALLOWED_ROLES.includes(session.user.role);
    if (!isAdmin) {
      // Check if manager of the employee
      const employee = await prisma.employee.findUnique({ where: { id: request.employeeId } });
      if (employee?.reportingManagerId !== session.user.id && employee?.firstManagerId !== session.user.id) {
        return NextResponse.json({ error: "Bu talebi onaylama yetkiniz yok" }, { status: 403 });
      }
    }

    const updatedRequest = await (prisma as any).overtimePreApproval.update({
      where: { id },
      data: {
        status,
        approverId: session.user.id,
        approvedAt: status === "APPROVED" ? new Date() : null,
        overrideReason: overrideReason || null
      }
    });

    // Audit Log
    await (prisma as any).overtimeAuditLog.create({
      data: {
        tenantId: tenantId!,
        employeeId: session.user.id!,
        actionType: status === "APPROVED" ? "PRE_APPROVE" : "PRE_REJECT",
        newValue: JSON.stringify({ id, status, overrideReason }),
      }
    });

    if (request.employee?.email) {
      const companyName = await getCompanyName(tenantId!);
      const mailCtx = {
        module: "overtime" as const,
        tenantId: tenantId!,
        entityId: request.id,
        employeeId: request.employeeId,
        employee: request.employee,
        companyName,
        details: `${request.plannedHours} saat fazla mesai ön onayı`,
        portalPath: "/panel/overtime",
        extra: {
          hours: String(request.plannedHours),
          overtime_date: new Date(request.requestedDate).toLocaleDateString("tr-TR"),
          overtime_type: "Ön onay",
        },
        referenceId: request.id,
      };
      if (status === "APPROVED") {
        void mailApproved(mailCtx, request.employee.email);
      } else if (status === "REJECTED") {
        void mailRejected(mailCtx, request.employee.email, overrideReason);
      }
    }

    return NextResponse.json({ request: updatedRequest, message: "İşlem başarılı" });
  } catch (error) {
    console.error("[PUT /api/overtime/pre-approval/approve]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
