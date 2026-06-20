import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronAuth } from "@/lib/tenant-auth";
import { fireWorkflowSlaReminder } from "@/lib/mail-studio/workflow-mail";

export async function GET(req: Request) {
  if (!verifyCronAuth(req)) {
    return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
  }

  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const pendingSteps = await prisma.workflowStepInstance.findMany({
    where: {
      status: "PENDING_APPROVAL",
      createdAt: { lt: threeDaysAgo },
    },
    include: {
      stepTemplate: true,
      workflowInstance: { include: { employee: true, tenant: true, workflowTemplate: true } },
      assignees: { include: { user: true } },
    },
  });

  let remindersSent = 0;

  for (const step of pendingSteps) {
    const emp = step.workflowInstance.employee;
    for (const assignee of step.assignees) {
      if (!assignee.user.email) continue;

      const token = await prisma.workflowToken.findFirst({
        where: { stepInstanceId: step.id, userId: assignee.userId, used: false },
      });

      const actionUrl = token
        ? `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/workflow/action?token=${token.token}`
        : undefined;

      void fireWorkflowSlaReminder(
        {
          tenantId: step.workflowInstance.tenantId,
          instanceId: step.workflowInstance.id,
          employee: {
            firstName: emp.firstName,
            lastName: emp.lastName,
            email: emp.email,
            department: emp.department,
          },
          workflowName: step.workflowInstance.workflowTemplate?.name || "Personel Hareketi",
          stepName: step.stepTemplate.questionText,
          assigneeName: assignee.user.username || assignee.user.email || "",
          actionUrl,
          daysOverdue: "3+",
        },
        assignee.user.email
      );
      remindersSent++;
    }
  }

  return NextResponse.json({
    success: true,
    message: "SLA hatırlatmaları Mail Stüdyosu üzerinden gönderildi.",
    remindersSent,
  });
}
