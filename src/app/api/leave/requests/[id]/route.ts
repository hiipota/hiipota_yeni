import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { id } = params;

    const request = await (prisma.leaveRequest.findFirst as any)({
      where: { id, tenantId: tenantId! },
      include: {
        employee: { select: { id: true, systemCode: true, firstName: true, lastName: true, department: true, photoUrl: true, email: true, hireDate: true } },
        leaveType: true,
        approvals: {
          include: { approver: { select: { id: true, firstName: true, lastName: true, email: true } } },
          orderBy: { approverOrder: "asc" },
        },
        backupAssignment: {
          include: {
            backup: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
        tenant: {
          include: {
            leaveConfigs: true
          }
        }
      },
    });

    if (!request) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    // Employee sadece kendi talebini görebilir
    const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role);
    if (!isManager) {
      const emp = await prisma.employee.findFirst({ where: { email: session.user.email ?? "", tenantId: tenantId! } });
      if (!emp || emp.id !== request.employeeId) {
        return NextResponse.json({ error: "Bu talebe erişim yetkiniz yok" }, { status: 403 });
      }
    }

    return NextResponse.json({ 
      request,
      config: (request as any).tenant?.leaveConfigs || null
    });
  } catch (error) {
    console.error("[GET /api/leave/requests/[id]]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { id } = params;
    const body = await req.json();
    const { action, reason } = body; 

    const request = await prisma.leaveRequest.findFirst({
      where: { id, tenantId: tenantId! },
      include: { leaveType: true, tenant: true },
    });
    if (!request) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role);
    const employee = await prisma.employee.findFirst({ where: { email: session.user.email ?? "", tenantId: tenantId! } });

    if (action === "OVERRIDE_APPROVE" || action === "OVERRIDE_REJECT") {
      if (!isManager) return NextResponse.json({ error: "Override yetkisi yok" }, { status: 403 });
      if (!reason) return NextResponse.json({ error: "Override için gerekçe zorunludur" }, { status: 422 });

      const newStatus = action === "OVERRIDE_APPROVE" ? "OVERRIDE_APPROVED" : "REJECTED";
      const prevStatus = request.status;

      await prisma.leaveRequest.update({
        where: { id },
        data: { status: newStatus, overrideReason: reason, overrideById: session.user.id, isOverride: true },
      });

      // Bakiye güncelle
      const balance = await prisma.leaveBalance.findUnique({
        where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: tenantId!, employeeId: request.employeeId, leaveTypeCode: request.leaveTypeCode, year: new Date(request.startDate).getFullYear() } },
      });
      if (balance) {
        if (action === "OVERRIDE_APPROVE" && prevStatus === "PENDING") {
          await prisma.leaveBalance.update({ where: { id: balance.id }, data: { pendingDays: { decrement: request.workingDays }, usedDays: { increment: request.workingDays } } });
        } else if (action === "OVERRIDE_REJECT" && prevStatus === "PENDING") {
          await prisma.leaveBalance.update({ where: { id: balance.id }, data: { pendingDays: { decrement: request.workingDays } } });
        }
      }

      await prisma.leaveAuditLog.create({
        data: { tenantId: tenantId!, leaveRequestId: id, action: "OVERRIDE", actorId: session.user.id!, actorRole: session.user.role, details: JSON.stringify({ newStatus, reason, prevStatus }) },
      });

      return NextResponse.json({ message: `Talep ${action === "OVERRIDE_APPROVE" ? "onaylandı" : "reddedildi"} (Override)` });
    }

    if (action === "CONFIRM_SIGNED_FORM") {
      if (session.user.role !== "HR_ADMIN" && session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Bu işlemi sadece İK yetkilileri yapabilir" }, { status: 403 });
      }

      await prisma.leaveRequest.update({
        where: { id },
        data: { 
          status: "COMPLETED",
          isSignedFormReceived: true,
          signedFormReceivedAt: new Date()
        } as any
      });

      // Bakiye güncelle
      const balance = await prisma.leaveBalance.findUnique({
        where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: tenantId!, employeeId: request.employeeId, leaveTypeCode: request.leaveTypeCode, year: new Date(request.startDate).getFullYear() } },
      });
      if (balance) {
        await prisma.leaveBalance.update({
          where: { id: balance.id },
          data: { 
            pendingDays: { decrement: request.workingDays },
            usedDays: { increment: request.workingDays }
          }
        });
      }

      await prisma.leaveAuditLog.create({
        data: { tenantId: tenantId!, leaveRequestId: id, action: "SIGNED_FORM_RECEIVED", actorId: session.user.id!, actorRole: session.user.role },
      });

      return NextResponse.json({ message: "İmzalı form alındı ve bakiye güncellendi." });
    }

    if (action === "CONFIRM_CANCEL_FORM") {
      if (session.user.role !== "HR_ADMIN" && session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Bu işlemi sadece İK yetkilileri yapabilir" }, { status: 403 });
      }

      await prisma.$transaction(async (tx) => {
        await (tx.leaveRequest.update as any)({
          where: { id },
          data: { 
            isCancelFormReceived: true,
            cancelFormReceivedAt: new Date()
          }
        });

        const balance = await tx.leaveBalance.findUnique({
          where: { tenantId_employeeId_leaveTypeCode_year: { tenantId: tenantId!, employeeId: request.employeeId, leaveTypeCode: request.leaveTypeCode, year: new Date(request.startDate).getFullYear() } },
        });

        if (balance) {
          if (request.isSignedFormReceived) {
            await tx.leaveBalance.update({
              where: { id: balance.id },
              data: { usedDays: { decrement: request.workingDays } }
            });
          } else {
            await tx.leaveBalance.update({
              where: { id: balance.id },
              data: { pendingDays: { decrement: request.workingDays } }
            });
          }
        }

        await tx.leaveAuditLog.create({
          data: { tenantId: tenantId!, leaveRequestId: id, action: "CANCEL_FORM_RECEIVED", actorId: session.user.id!, actorRole: session.user.role, details: JSON.stringify({ message: "İptal onaylandı ve bakiye iade edildi." }) },
        });
      });

      return NextResponse.json({ message: "İptal formu alındı ve bakiye iade edildi." });
    }

    return NextResponse.json({ error: "Geçersiz işlem" }, { status: 422 });
  } catch (error) {
    console.error("[PATCH /api/leave/requests/[id]]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
