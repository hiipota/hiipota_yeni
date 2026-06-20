import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { mailApproved, getCompanyName } from "@/lib/mail-studio/approval-mail";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userEmployeeId = session.user.employeeId;
    if (!userEmployeeId) return NextResponse.json([]);

    const { searchParams } = new URL(request.url);
    const periodId = searchParams.get("periodId");

    if (!periodId) return NextResponse.json({ error: "Period ID required" }, { status: 400 });

    // Amir olarak kendine bağlı ve form doldurmuş çalışanları getir
    const responses = await prisma.trainingNeedsResponse.findMany({
      where: {
        periodId,
        employee: {
          firstManagerId: userEmployeeId
        },
        status: { in: ["EMPLOYEE_COMPLETED", "MANAGER_PENDING", "COMPLETED", "HR_REVIEW"] }
      },
      include: {
        employee: true,
        selections: {
          orderBy: { order: 'asc' },
          include: {
            trainingItem: true,
            managerAlternativeTraining: true
          }
        }
      }
    });

    return NextResponse.json(responses);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN","MANAGER"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { responseId, approvals, isDraft } = body;
    const targetStatus = isDraft ? "MANAGER_PENDING" : "COMPLETED"; // approvals: array of { selectionId, isApprovedByManager, managerAlternativeTrainingId, managerReasonDropdown, managerFreeText }

    const response = await prisma.trainingNeedsResponse.findUnique({
      where: { id: responseId },
      include: { employee: true }
    });

    if (!response) return NextResponse.json({ error: "Response not found" }, { status: 404 });

    // Her bir seçim için amir kararını kaydet
    for (const app of approvals) {
      await prisma.trainingNeedsSelection.update({
        where: { id: app.selectionId },
        data: {
          isApprovedByManager: app.isApprovedByManager,
          managerAlternativeTrainingId: app.managerAlternativeTrainingId || null,
          managerReasonDropdown: app.managerReasonDropdown || null,
          managerFreeText: app.managerFreeText || null,
          order: typeof app.order === 'number' ? app.order : 0
        }
      });
    }

    // Response status'ünü güncelle
    const updatedResponse = await prisma.trainingNeedsResponse.update({
      where: { id: responseId },
      data: {
        status: targetStatus, // Süreç tamamlandı
        updatedAt: new Date()
      }
    });

    if (!isDraft && response.employee?.email) {
      const companyName = await getCompanyName(session.user.tenantId!);
      void mailApproved(
        {
          module: "training_needs",
          tenantId: session.user.tenantId!,
          entityId: response.id,
          employeeId: response.employeeId,
          employee: {
            firstName: response.employee.firstName,
            lastName: response.employee.lastName,
            email: response.employee.email,
            department: response.employee.department,
          },
          companyName,
          details: "Eğitim ihtiyaç formu amir onayı tamamlandı",
          portalPath: "/panel/training-needs",
          referenceId: response.id,
        },
        response.employee.email
      );
    }

    // Audit log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        action: "APPROVE_RESPONSE",
        details: JSON.stringify({ responseId, employeeId: response.employeeId })
      }
    });

    return NextResponse.json(updatedResponse);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
