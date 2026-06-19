import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronAuth } from "@/lib/tenant-auth";

export async function GET(req: Request) {
  if (!verifyCronAuth(req)) {
    return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
  }

  // 3 Günden fazla bekleyen görevleri bul
  const threeDaysAgo = new Date();
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

  const pendingSteps = await prisma.workflowStepInstance.findMany({
    where: {
      status: "PENDING_APPROVAL",
      createdAt: { lt: threeDaysAgo }
    },
    include: {
      stepTemplate: true,
      workflowInstance: { include: { employee: true, tenant: true } },
      assignees: { include: { user: true } }
    }
  });

  const emailPayloads = [];

  for (const step of pendingSteps) {
    // Sadece son hatırlatmanın üzerinden 24 saat geçmiş olanlara veya hiç hatırlatma gitmemiş olanlara atalım
    // Basitlik için doğrudan bekleyenlere eklenecek, ancak gerçekte Activity/Log tablosundan son hatırlatma tarihine bakılabilir
    
    for (const assignee of step.assignees) {
      if (assignee.user.email) {
        // Bu kullanıcı için geçerli token'ı bulalım ki mailden direkt işleme gitsin
        const token = await prisma.workflowToken.findFirst({
           where: { stepInstanceId: step.id, userId: assignee.userId, used: false }
        });
        
        const actionUrl = token ? `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/workflow/action?token=${token.token}` : '#';

        emailPayloads.push({
          tenantId: step.workflowInstance.tenantId,
          to: assignee.user.email,
          subject: `GECİKEN GÖREV HATIRLATMASI: ${step.workflowInstance.employee.firstName} ${step.workflowInstance.employee.lastName}`,
          body: `<div style="font-family:sans-serif; color:#333;">
                  <h2 style="color:#e11d48;">Süresi Geçen Görev Uyarısı</h2>
                  <p>Merhaba <strong>${assignee.user.username}</strong>,</p>
                  <p><strong>${step.workflowInstance.employee.firstName} ${step.workflowInstance.employee.lastName}</strong> personeline ait süreçte size atanan görevin üzerinden 3 günden fazla zaman geçmiştir.</p>
                  <p style="background-color:#f1f5f9; padding:15px; border-radius:8px;"><strong>Görev:</strong> ${step.stepTemplate.questionText}</p>
                  <br/>
                  <p><a href="${actionUrl}" style="background-color:#e11d48; color:#fff; padding:12px 24px; text-decoration:none; border-radius:6px; font-weight:bold;">Görevi Şimdi Tamamla</a></p>
                  <br/>
                  <p style="font-size:12px; color:#64748b;">Lütfen personel sürecinin aksamaması için görevi en kısa sürede tamamlayınız.</p>
                 </div>`,
          status: "PENDING"
        });
      }
    }
  }

  if (emailPayloads.length > 0) {
    await prisma.emailQueue.createMany({ data: emailPayloads });
  }

  return NextResponse.json({ 
    success: true, 
    message: "Hatırlatmalar oluşturuldu.",
    remindersSent: emailPayloads.length 
  });
}
