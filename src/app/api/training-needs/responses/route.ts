import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { mailOnRequestCreated, mailApproved, getCompanyName } from "@/lib/mail-studio/approval-mail";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const periodId = searchParams.get("periodId");
    const employeeId = searchParams.get("employeeId"); // Belirli bir personel için sorgu (Amir/HR için)

    if (!periodId) return NextResponse.json({ error: "Period ID is required" }, { status: 400 });

    const userEmployeeId = session.user.employeeId || "";

    // Personel Modu: Kendi formunu getir
    if (!employeeId) {
      const response = await prisma.trainingNeedsResponse.findFirst({
        where: { periodId, employeeId: userEmployeeId },
        include: {
          selections: {
            orderBy: { order: "asc" },
            include: {
              trainingItem: true,
              managerAlternativeTraining: true
            }
          }
        }
      });
      return NextResponse.json(response || null);
    }

    // Amir / HR Modu: Belirtilen personelin formunu getir
    const response = await prisma.trainingNeedsResponse.findFirst({
      where: { periodId, employeeId },
      include: {
        employee: true,
        selections: {
          orderBy: { order: "asc" },
          include: {
            trainingItem: true,
            managerAlternativeTraining: true
          }
        }
      }
    });

    return NextResponse.json(response || null);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { periodId, selections, additionalRequest, isDraft } = body;
    const targetStatus = isDraft ? "DRAFT" : "EMPLOYEE_COMPLETED";

    const userEmployeeId = session.user.employeeId;
    if (!userEmployeeId) return NextResponse.json({ error: "Employee profile not found" }, { status: 400 });

    const period = await prisma.trainingNeedsPeriod.findUnique({ where: { id: periodId } });
    if (!period) return NextResponse.json({ error: "Period not found" }, { status: 404 });
    if (period.status !== "ACTIVE") return NextResponse.json({ error: "Period is not active" }, { status: 400 });

    if (selections.length > 5) {
      return NextResponse.json({ error: "En fazla 5 eğitim seçebilirsiniz." }, { status: 400 });
    }

    // Var olan yanıtı bul veya yeni oluştur
    let response = await prisma.trainingNeedsResponse.findFirst({
      where: { periodId, employeeId: userEmployeeId }
    });

    if (response && response.status !== "DRAFT") {
      return NextResponse.json({ error: "Gönderilen form üzerinde değişiklik yapılamaz. Kayıt kilitlidir." }, { status: 400 });
    }

    if (!response) {
      response = await prisma.trainingNeedsResponse.create({
        data: {
          tenantId: session.user.tenantId,
          periodId,
          employeeId: userEmployeeId,
          status: targetStatus,
          additionalRequest
        }
      });
    } else {
      response = await prisma.trainingNeedsResponse.update({
        where: { id: response.id },
        data: {
          status: targetStatus,
          additionalRequest,
          updatedAt: new Date()
        }
      });
      // Eski seçimleri sil
      await prisma.trainingNeedsSelection.deleteMany({
        where: { responseId: response.id }
      });
    }

    // Seçimleri kaydet
    for (let i = 0; i < selections.length; i++) {
      const sel = selections[i];
      await prisma.trainingNeedsSelection.create({
        data: {
          responseId: response.id,
          trainingItemId: sel.trainingItemId,
          reason: sel.reason,
          order: i
        }
      });
    }

    // Amire mail ve notification gönder
    if (!isDraft) {
      const employee = await prisma.employee.findUnique({
      where: { id: userEmployeeId },
      include: { firstManager: true }
    });

    if (employee && employee.firstManager) {
      const manager = employee.firstManager;
      if (manager.userId) {
        // Dashboard notification
        await prisma.notification.create({
          data: {
            userId: manager.userId,
            title: "Personel Eğitim Talebi Onay Bekliyor",
            content: `${employee.firstName} ${employee.lastName} eğitim ihtiyaç formunu doldurdu ve onayınızı bekliyor.`,
            type: "INFO",
            link: "/panel/training-needs"
          }
        });
      }

      if (manager.email) {
        // Mail queue (legacy)
        await prisma.emailQueue.create({
          data: {
            tenantId: session.user.tenantId,
            userId: manager.userId || "",
            to: manager.email,
            subject: "Personel Eğitim Değerlendirmesi Onayınızı Bekliyor",
            body: `Merhaba ${manager.firstName} ${manager.lastName},\n\nSize bağlı personellerden ${employee.firstName} ${employee.lastName} eğitim ihtiyaç analizini tamamlamıştır.\n\nPersonelin gelişim ihtiyaçlarını değerlendirmeniz ve onayınız beklenmektedir.\n\nTeşekkür ederiz.`,
            status: "PENDING"
          }
        });

        const companyName = await getCompanyName(session.user.tenantId!);
        void mailOnRequestCreated(
          {
            module: "training_needs",
            tenantId: session.user.tenantId!,
            entityId: response.id,
            employeeId: userEmployeeId,
            employee: {
              firstName: employee.firstName,
              lastName: employee.lastName,
              email: employee.email,
              department: employee.department,
            },
            manager: {
              firstName: manager.firstName,
              lastName: manager.lastName,
              email: manager.email,
            },
            companyName,
            details: `Eğitim ihtiyaç formu — ${selections.length} seçim`,
            portalPath: "/panel/training-needs",
            extra: {
              training_name: period.name || "Eğitim ihtiyaç dönemi",
            },
            referenceId: response.id,
          },
          { approverEmail: manager.email }
        );
      }
    }
    }
    
    // Audit log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        action: "SUBMIT_RESPONSE",
        details: JSON.stringify({ responseId: response.id, selectionCount: selections.length })
      }
    });

    return NextResponse.json(response);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
