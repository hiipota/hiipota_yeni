
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { items, action, reason, standardReasonId } = await req.json();
  // items: Array of { id, type }
  // action: 'APPROVE' | 'REJECT'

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

  const results = [];

  for (const item of items) {
    try {
      if (item.type === 'LEAVE') {
        if (!canApproveLeaves) {
          results.push({ id: item.id, success: false, error: "İzin onaylama yetkiniz bulunmamaktadır." });
          continue;
        }
        await prisma.leaveApproval.update({
          where: { id: item.id, tenantId },
          data: {
            status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
            note: reason,
            decidedAt: new Date()
          }
        });
        
        // If rejected, also update the main request
        if (action === 'REJECT') {
          const approval = await prisma.leaveApproval.findUnique({ where: { id: item.id } });
          if (approval) {
            await prisma.leaveRequest.update({
              where: { id: approval.leaveRequestId },
              data: { status: 'REJECTED', rejectionReason: reason, standardReasonId }
            });
          }
        } else {
          // Check if all steps approved... (Simplified for now)
        }
      } else if (item.type === 'EXPENSE') {
        if (!canApproveExpenses) {
          results.push({ id: item.id, success: false, error: "Masraf onaylama yetkiniz bulunmamaktadır." });
          continue;
        }
        await prisma.expense.update({
          where: { id: item.id, tenantId },
          data: {
            status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
            rejectionReason: action === 'REJECT' ? reason : null,
            standardReasonId: action === 'REJECT' ? standardReasonId : null,
            reviewNotes: action === 'APPROVE' ? 'Bulk approved' : null
          }
        });
      } else if (item.type === 'OVERTIME') {
        if (!canApproveOvertime) {
          results.push({ id: item.id, success: false, error: "Fazla mesai onaylama yetkiniz bulunmamaktadır." });
          continue;
        }
        await prisma.overtimePreApproval.update({
          where: { id: item.id, tenantId },
          data: {
            status: action === 'APPROVE' ? 'APPROVED' : 'REJECTED',
            overrideReason: reason,
            standardReasonId: action === 'REJECT' ? standardReasonId : null,
            approvedAt: action === 'APPROVE' ? new Date() : null
          }
        });
      } else if (item.type === 'WORKFLOW') {
        await prisma.workflowStepInstance.update({
          where: { id: item.id },
          data: {
            status: action === 'APPROVE' ? 'COMPLETED' : 'REJECTED',
            approvalNote: reason,
            approvalDate: new Date(),
            approvedById: user.id
          }
        });
      }
      results.push({ id: item.id, success: true });
    } catch (e) {
      console.error(`Error processing ${item.type} ${item.id}:`, e);
      results.push({ id: item.id, success: false, error: (e as any).message });
    }
  }

  return NextResponse.json({ results });
}
