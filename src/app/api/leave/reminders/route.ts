import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendLeaveMail } from "@/lib/leave-mail";
import { resolveTriggerRule } from "@/lib/mail-studio/trigger-service";

export async function GET(req: NextRequest) {
  try {
    const now = new Date();
    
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
      const trigger = await resolveTriggerRule("leave", approval.tenantId, "REMINDER");
      if (!trigger.effectiveAutoSend) continue;

      const repeatMs = (trigger.repeatHours ?? 72) * 60 * 60 * 1000;
      const ageMs = now.getTime() - approval.createdAt.getTime();
      if (ageMs < repeatMs) continue;
      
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
