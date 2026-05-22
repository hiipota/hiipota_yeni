import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  // CRON güvenlik kontrolü
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET || "cron_secret"}`) {
    // return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  // İşlem bekleyen adımları bul (PENDING_APPROVAL veya APPROVED/IN_PROGRESS)
  const pendingSteps = await prisma.workflowStepInstance.findMany({
    where: {
      status: { in: ["PENDING_APPROVAL", "APPROVED", "IN_PROGRESS"] }
    },
    include: {
      workflowInstance: { include: { tenant: true, employee: true } },
      stepTemplate: true,
      assignees: { include: { user: true } },
      tokens: { orderBy: { createdAt: 'desc' }, take: 1 }
    }
  });

  let reminderCount = 0;

  for (const step of pendingSteps) {
    const tenantSettingsStr = step.workflowInstance.tenant.settingsJson;
    let settings = { personelMovements: { reminder_interval_hours: 24 } };
    try { settings = JSON.parse(tenantSettingsStr || "{}"); } catch (e) {}

    const intervalHours = settings.personelMovements?.reminder_interval_hours || 24;
    
    // Son token ne zaman oluşturulmuş? (E-posta ne zaman gönderilmiş)
    const lastToken = step.tokens[0];
    if (!lastToken) continue;

    const now = new Date();
    const hoursSinceLastEmail = (now.getTime() - lastToken.createdAt.getTime()) / (1000 * 60 * 60);

    // Eğer belirlenen süreyi geçmişse hatırlatıcı at
    if (hoursSinceLastEmail >= intervalHours) {
      
      // Bekleyen rolleri filtrele
      const targetRoles: string[] = [];
      if (step.status === "PENDING_APPROVAL") targetRoles.push("APPROVER");
      else targetRoles.push("EXECUTOR");

      const targetAssignees = step.assignees.filter(a => targetRoles.includes(a.role));

      for (const assignee of targetAssignees) {
        // Yeni bir token süresi uzat
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);

        await prisma.workflowToken.update({
          where: { id: lastToken.id },
          data: { expiresAt }
        });

        // E-posta kuyruğuna hatırlatıcı ekle
        await prisma.emailQueue.create({
          data: {
            tenantId: step.workflowInstance.tenantId,
            userId: assignee.userId,
            to: (assignee as any).user.email,
            subject: `HATIRLATMA: ${step.stepTemplate.questionText}`,
            body: `Bu işlem gecikmiştir. Personel: ${step.workflowInstance.employee.firstName} ${step.workflowInstance.employee.lastName}<br>Lütfen en kısa sürede işlemi tamamlayın. İşlem Linki: /workflow/action?token=${lastToken.token}`
          }
        });

        reminderCount++;
      }
    }
  }

  return NextResponse.json({ success: true, remindersQueued: reminderCount });
}
