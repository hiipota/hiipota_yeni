import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendLeaveMail } from "@/lib/leave-mail";

export async function GET(req: NextRequest) {
  try {
    // This would typically be secured with a secret key or only allowed from localhost/cron
    const now = new Date();
    
    // 1. Find pending approvals
    const pendingApprovals = await prisma.leaveApproval.findMany({
      where: {
        status: "PENDING",
        tokenExpiresAt: { gt: now }
      },
      include: {
        leaveRequest: {
          include: {
            employee: true,
            leaveType: true
          }
        },
        approver: true
      }
    });

    let count = 0;
    for (const approval of pendingApprovals) {
      // Check settings for the tenant
      const settings = await prisma.leaveMailSettings.findUnique({
        where: { tenantId: approval.tenantId }
      });

      if (!settings || !settings.enableReminders) continue;

      // Logic for frequency: e.g., if created 3 days ago and not reminded yet
      // For simplicity, we just send to all pending for now
      
      if (approval.approver.email) {
        await sendLeaveMail(approval.tenantId, "REMINDER", approval.approver.email, {
          employee_name: `${approval.leaveRequest.employee.firstName} ${approval.leaveRequest.employee.lastName}`,
          manager_name: `${approval.approver.firstName} ${approval.approver.lastName}`,
          leave_type: approval.leaveRequest.leaveType.name,
          start_date: approval.leaveRequest.startDate.toLocaleDateString("tr-TR"),
          end_date: approval.leaveRequest.endDate.toLocaleDateString("tr-TR"),
          total_days: approval.leaveRequest.workingDays.toString(),
          company_name: "Hiipota",
          approval_link: `${process.env.NEXTAUTH_URL}/api/leave/approvals/token?token=${approval.actionToken}&action=APPROVED`
        });
        count++;
      }
    }

    return NextResponse.json({ message: `${count} adet hatırlatma maili oluşturuldu.` });
  } catch (error) {
    console.error("[GET /api/leave/reminders]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
