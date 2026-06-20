import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronAuth } from "@/lib/tenant-auth";
import { fireWorkflowIntervalReminder } from "@/lib/mail-studio/workflow-mail";

export async function POST(req: NextRequest) {
  if (!verifyCronAuth(req)) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const pendingSteps = await prisma.workflowStepInstance.findMany({
    where: {
      status: { in: ["PENDING_APPROVAL", "APPROVED", "IN_PROGRESS"] },
    },
    include: {
      workflowInstance: { include: { tenant: true, employee: true, workflowTemplate: true } },
      stepTemplate: true,
      assignees: { include: { user: true } },
      tokens: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  let reminderCount = 0;

  for (const step of pendingSteps) {
    const tenantSettingsStr = step.workflowInstance.tenant.settingsJson;
    let settings: { personelMovements?: { reminder_interval_hours?: number } } = {
      personelMovements: { reminder_interval_hours: 24 },
    };
    try {
      settings = JSON.parse(tenantSettingsStr || "{}");
    } catch {
      /* ignore */
    }

    const intervalHours = settings.personelMovements?.reminder_interval_hours || 24;
    const lastToken = step.tokens[0];
    if (!lastToken) continue;

    const now = new Date();
    const hoursSinceLastEmail =
      (now.getTime() - lastToken.createdAt.getTime()) / (1000 * 60 * 60);

    if (hoursSinceLastEmail >= intervalHours) {
      const targetRoles: string[] =
        step.status === "PENDING_APPROVAL" ? ["APPROVER"] : ["EXECUTOR"];

      const targetAssignees = step.assignees.filter((a) => targetRoles.includes(a.role));
      const emp = step.workflowInstance.employee;

      for (const assignee of targetAssignees) {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);

        await prisma.workflowToken.update({
          where: { id: lastToken.id },
          data: { expiresAt },
        });

        const actionUrl = `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/workflow/action?token=${lastToken.token}`;

        if (assignee.user.email) {
          void fireWorkflowIntervalReminder(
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
            },
            assignee.user.email
          );
          reminderCount++;
        }
      }
    }
  }

  return NextResponse.json({ success: true, remindersQueued: reminderCount });
}
