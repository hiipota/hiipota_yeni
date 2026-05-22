import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function POST(
  req: NextRequest,
  { params }: { params: { stepId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  if (!["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Görev devri için yetkiniz yok" }, { status: 403 });
  }

  const { newUserId } = await req.json();
  if (!newUserId) {
    return NextResponse.json({ error: "Yeni sorumlu seçilmedi" }, { status: 400 });
  }

  const stepInstance = await prisma.workflowStepInstance.findUnique({
    where: { id: params.stepId },
    include: {
      workflowInstance: { include: { employee: true } },
      stepTemplate: true,
      assignees: true
    }
  });

  if (!stepInstance) {
    return NextResponse.json({ error: "Görev bulunamadı" }, { status: 404 });
  }

  if (stepInstance.status === "COMPLETED" || stepInstance.status === "NOT_COMPLETED" || stepInstance.status === "REJECTED") {
    return NextResponse.json({ error: "Kapanmış bir görev devredilemez" }, { status: 400 });
  }

  const newUser = await prisma.user.findUnique({ where: { id: newUserId } });
  if (!newUser) {
    return NextResponse.json({ error: "Yeni kullanıcı bulunamadı" }, { status: 404 });
  }

  if (newUser.tenantId === "cmp2prmkk0000czmqnb8rjosq") {
    const email = newUser.email?.toLowerCase();
    const username = newUser.username?.toLowerCase();
    const firstName = newUser.firstName?.toLowerCase();
    const lastName = newUser.lastName?.toLowerCase();
    if (
      email === "melis.yilmaz@teknopark.com" ||
      email === "melis.yilmaz@teknopark.com.tr" ||
      email === "melis.yilmaz@example.com" ||
      username === "melis.yilmaz@teknopark.com" ||
      username === "melis.yilmaz@teknopark.com.tr" ||
      username === "melis.yilmaz@example.com" ||
      (firstName === "melis" && (lastName === "yilmaz" || lastName === "yılmaz"))
    ) {
      return NextResponse.json({ error: "Melis Yılmaz Teknopark A.Ş. süreçlerinde sorumlu olamaz." }, { status: 400 });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.stepAssignee.deleteMany({
      where: { stepInstanceId: params.stepId }
    });

    await tx.workflowToken.updateMany({
      where: { stepInstanceId: params.stepId },
      data: { used: true }
    });

    await tx.stepAssignee.create({
      data: {
        stepInstanceId: params.stepId,
        userId: newUserId,
        role: "EXECUTOR"
      }
    });

    const tokenString = crypto.randomBytes(32).toString('hex');
    await tx.workflowToken.create({
      data: {
        stepInstanceId: params.stepId,
        userId: newUserId,
        token: tokenString,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      }
    });

    await tx.workflowActionLog.create({
      data: {
        tenantId: stepInstance.workflowInstance.tenantId,
        entityType: "WORKFLOW_STEP_INSTANCE",
        entityId: stepInstance.id,
        action: "DELEGATED",
        userId: session.user.id,
        details: `Görev ${newUser.username} (${newUser.email}) kişisine devredildi.`,
        ipAddress: (req as any).ip || req.headers.get("x-forwarded-for") || "127.0.0.1"
      }
    });

    if (newUser.email) {
      const actionUrl = `/workflow/action?token=${tokenString}`;
      await tx.emailQueue.create({
        data: {
          tenantId: stepInstance.workflowInstance.tenantId,
          to: newUser.email,
          subject: `Devredilen Görev: ${stepInstance.workflowInstance.employee.firstName} ${stepInstance.workflowInstance.employee.lastName}`,
          body: `<p>Merhaba ${newUser.username},</p>
                 <p>Size bir süreç görevi <strong>devredildi</strong>.</p>
                 <p><strong>Personel:</strong> ${stepInstance.workflowInstance.employee.firstName} ${stepInstance.workflowInstance.employee.lastName}</p>
                 <p><strong>Görev:</strong> ${stepInstance.stepTemplate.questionText}</p>
                 <p><a href="${actionUrl}" style="padding: 10px 20px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 5px;">Görevi Görüntüle ve İşlem Yap</a></p>`,
          status: "PENDING"
        }
      });
    }
  });

  return NextResponse.json({ success: true });
}