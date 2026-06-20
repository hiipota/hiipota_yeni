import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { fireWorkflowCancelled } from "@/lib/mail-studio/workflow-mail";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { status, cancelReason } = await req.json(); // "CANCELLED" or "COMPLETED"

  if (!["CANCELLED", "COMPLETED"].includes(status)) {
    return NextResponse.json({ error: "Geçersiz durum" }, { status: 400 });
  }

  if (status === "CANCELLED" && !cancelReason?.trim()) {
    return NextResponse.json({ error: "İptal nedeni zorunludur" }, { status: 400 });
  }

  const workflow = await prisma.workflowInstance.findUnique({
    where: { id: params.id },
    include: {
      tenant: true,
      employee: {
        select: { id: true, firstName: true, lastName: true, email: true, department: true },
      },
      workflowTemplate: { select: { name: true, type: true } },
    },
  });

  if (!workflow) return NextResponse.json({ error: "Süreç bulunamadı" }, { status: 404 });

  // Yetki kontrolü: Super Admin veya kendi şirketi
  if (session.user.role !== "SUPER_ADMIN" && workflow.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  // Sadece Adminler iptal edebilir/bitirebilir (HR_ADMIN, COMPANY_ADMIN, SUPER_ADMIN)
  if (!["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  }

  await prisma.$transaction([
    // Süreci güncelle
    prisma.workflowInstance.update({
      where: { id: params.id },
      data: { 
        status,
        cancelReason: status === "CANCELLED" ? cancelReason : null
      }
    }),
    // Bekleyen adımları da iptal et (eğer iptal ediliyorsa)
    prisma.workflowStepInstance.updateMany({
      where: { 
        workflowInstanceId: params.id,
        status: { in: ["PENDING_APPROVAL", "NOT_STARTED", "IN_PROGRESS", "APPROVED"] }
      },
      data: { status: status === "CANCELLED" ? "REJECTED" : "COMPLETED" }
    }),
    // Aktivite logu ekle
    prisma.activity.create({
      data: {
        tenantId: workflow.tenantId,
        userId: session.user.id,
        type: status === "CANCELLED" ? "WORKFLOW_CANCELLED" : "WORKFLOW_COMPLETED",
        content: `İş akışı (${workflow.processNumber || params.id}) ${status === "CANCELLED" ? `iptal edildi. Neden: ${cancelReason}` : "sonlandırıldı"}.`
      }
    }),
    // Detaylı Audit Log ekle
    prisma.workflowActionLog.create({
      data: {
        tenantId: workflow.tenantId,
        entityType: "WORKFLOW_INSTANCE",
        entityId: workflow.id,
        action: status,
        userId: session.user.id,
        details: `Süreç kapatıldı. Neden: ${cancelReason || 'Tamamlandı'}`,
        ipAddress: (req as any).ip || req.headers.get("x-forwarded-for") || "127.0.0.1"
      }
    })
  ]);

  // HR_ADMIN iptal/kapatma yaptıysa, Company Admin'lere bilgi maili gönder
  if (session.user.role === "HR_ADMIN" && workflow.tenantId) {
    const companyAdmins = await prisma.user.findMany({
      where: { tenantId: workflow.tenantId, role: "COMPANY_ADMIN" }
    });

    if (companyAdmins.length > 0) {
      const emailPayloads = companyAdmins.map(admin => ({
        tenantId: workflow.tenantId,
        to: admin.email || "",
        subject: `Personel Süreci Kapatıldı: ${workflow.processNumber || 'Bilinmiyor'}`,
        body: `<p>Merhaba ${admin.username},</p>
               <p><strong>${workflow.snapFirstName} ${workflow.snapLastName}</strong> personeline ait süreç <strong>${(session.user as any).username || session.user.name}</strong> (Personel Hareketleri Sorumlusu) tarafından kapatılmıştır/iptal edilmiştir.</p>
               <p>Durum: ${status}</p>
               ${cancelReason ? `<p>İptal Nedeni: ${cancelReason}</p>` : ''}
               <p>İyi çalışmalar.</p>`,
        status: "PENDING"
      }));

      await prisma.emailQueue.createMany({
        data: emailPayloads
      });
    }
  }

  if (status === "CANCELLED" && workflow.employee?.email) {
    void fireWorkflowCancelled(
      {
        tenantId: workflow.tenantId,
        instanceId: workflow.id,
        employee: workflow.employee,
        workflowName: workflow.workflowTemplate?.name || "Personel süreci",
        movementType: workflow.workflowTemplate?.type || "Hareket",
      },
      workflow.employee.email,
      cancelReason
    );
  }

  return NextResponse.json({ success: true });
}
