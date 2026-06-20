import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { MANAGE_ROLES, assertResourceTenant } from "@/lib/tenant-auth";
import { fireWorkflowRequestSubmitted } from "@/lib/mail-studio/workflow-mail";

function isMelisYilmazInTeknopark(user: { email: string | null; tenantId: string | null }) {
  if (user.tenantId === "cmp2prmkk0000czmqnb8rjosq") {
    const email = user.email?.toLowerCase();
    if (email === "melis.yilmaz@teknopark.com" || email === "melis.yilmaz@teknopark.com.tr" || email === "melis.yilmaz@example.com") {
      return true;
    }
  }
  return false;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const role = session.user.role;
    const authorizedModules = Array.isArray((session.user as any).authorizedModules)
      ? (session.user as any).authorizedModules
      : [];
    const canStartWorkflow =
      MANAGE_ROLES.includes(role as (typeof MANAGE_ROLES)[number]) ||
      authorizedModules.includes("movements");

    if (!canStartWorkflow) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const body = await req.json();
    const { 
      employeeId, 
      newStatus, 
      templateId, 
      movementDate, 
      targetDepartment, 
      targetTitle, 
      isTemporary, 
      returnDate,
      stepConfigurations 
    } = body; 

    if (!employeeId) {
      return NextResponse.json({ error: "employeeId zorunludur" }, { status: 400 });
    }

    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { tenant: true }
    });

    if (!employee) {
      return NextResponse.json({ error: "Personel bulunmadı" }, { status: 404 });
    }

    if (!assertResourceTenant(session, employee.tenantId)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const isTeknopark = employee.tenantId === "cmp2prmkk0000czmqnb8rjosq";
    const type = templateId ? null : (newStatus === "ACTIVE" ? "ONBOARDING" : "OFFBOARDING");

    // Mükerrer kontrolü: Aynı personele ait aktif (devam eden) süreç var mı?
    const existingActive = await prisma.workflowInstance.findFirst({
      where: {
        employeeId,
        status: { in: ["PENDING", "IN_PROGRESS"] }
      },
      include: { workflowTemplate: true }
    });

    if (existingActive) {
      return NextResponse.json({ 
        error: `Bu personel için zaten devam eden bir ${existingActive.workflowTemplate.name} süreci bulunuyor. Yeni bir süreç başlatılamaz.` 
      }, { status: 400 });
    }

    // Pasif personele süreç başlatılamaz kontrolü
    if (employee.employmentStatus === "INACTIVE" || employee.employmentStatus === "TERMINATED") {
       return NextResponse.json({
         error: "Pasif durumdaki personele süreç başlatılamaz."
       }, { status: 400 });
    }

    // Şablonu bul
    let template;
    if (templateId) {
      template = await prisma.workflowTemplate.findUnique({
        where: { id: templateId },
        include: { steps: { where: { isActive: true } } }
      });
      if (template && template.tenantId && template.tenantId !== employee.tenantId) {
        return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
      }
    } else {
      template = await prisma.workflowTemplate.findFirst({
        where: { tenantId: employee.tenantId, type: type as string, isActive: true },
        include: { steps: { where: { isActive: true } } }
      });
      if (!template) {
        template = await prisma.workflowTemplate.findFirst({
          where: { tenantId: null, type: type as string, isActive: true },
          include: { steps: { where: { isActive: true } } }
        });
      }
    }

    if (!template) {
      return NextResponse.json({ error: "Uygun iş akışı şablonu bulunamadı" }, { status: 404 });
    }

    const emailTemplateType = template.type === "ONBOARDING" ? "ONBOARDING_ACTION" : "OFFBOARDING_ACTION";
    let emailTpl = await prisma.workflowEmailTemplate.findFirst({
      where: { tenantId: employee.tenantId, type: emailTemplateType }
    });
    if (!emailTpl) {
      emailTpl = await prisma.workflowEmailTemplate.findFirst({
        where: { tenantId: null, type: emailTemplateType }
      });
    }

    // Önceden gerekli verileri çekelim (Transaction dışında)
    const companyAdmin = await prisma.user.findFirst({
      where: { tenantId: employee.tenantId, role: "COMPANY_ADMIN" }
    });

    const defaultAssignees = await prisma.workflowDefaultAssignee.findMany({
      where: { tenantId: employee.tenantId }
    });

    // Tüm olası atanan kullanıcıları önceden bulalım
    const allUserIds = new Set<string>();
    if (companyAdmin) allUserIds.add(companyAdmin.id);
    defaultAssignees.forEach(a => allUserIds.add(a.userId));

    // Custom atamalar varsa ekle
    if (!isTeknopark && stepConfigurations) {
      Object.values(stepConfigurations).forEach((cfg: any) => {
        if (cfg?.userId) {
          allUserIds.add(cfg.userId);
        }
      });
    }

    const usersMap = new Map<string, any>();
    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(allUserIds) } }
    });
    users.forEach(u => usersMap.set(u.id, u));

    let previewEmail: any = null;

    const result = await prisma.$transaction(async (tx) => {
      await tx.activity.create({
        data: {
          tenantId: employee.tenantId,
          userId: session.user.id,
          type: "WORKFLOW_STARTED",
          content: `${employee.firstName} ${employee.lastName} için ${template.name} süreci başlatıldı.`
        }
      });

      // PH Numarası Oluşturma
      const year = new Date().getFullYear();
      const count = await tx.workflowInstance.count({
        where: { processNumber: { startsWith: `PH-${year}-` } }
      });
      const processNumber = `PH-${year}-${String(count + 1).padStart(5, '0')}`;

      // İlk skip edilmeyen adımın indeksini bulalım
      let firstActiveIndex = -1;
      for (let i = 0; i < template.steps.length; i++) {
        const step = template.steps[i];
        const config = !isTeknopark ? stepConfigurations?.[step.id] : null;
        const isSkipped = config?.skipped === true;
        if (!isSkipped) {
          firstActiveIndex = i;
          break;
        }
      }

      const allSkipped = firstActiveIndex === -1;
      const instanceStatus = allSkipped ? "COMPLETED" : "IN_PROGRESS";

      const instance = await tx.workflowInstance.create({
        data: {
          tenantId: employee.tenantId,
          employeeId: employee.id,
          workflowTemplateId: template.id,
          processNumber: processNumber,
          status: instanceStatus,
          snapFirstName: employee.firstName,
          snapLastName: employee.lastName,
          snapDepartment: employee.department,
          snapTitle: employee.title,
          snapCompany: employee.tenant?.name || "",
          snapEmployeeCode: employee.nationalId || employee.id.slice(-6),
          movementDate: movementDate ? new Date(movementDate) : null,
          targetDepartment: targetDepartment || null,
          targetTitle: targetTitle || null,
          isTemporary: isTemporary || false,
          returnDate: returnDate ? new Date(returnDate) : null,
        }
      });

      // Audit Log Ekleme
      await tx.workflowActionLog.create({
        data: {
          tenantId: employee.tenantId,
          entityType: "WORKFLOW_INSTANCE",
          entityId: instance.id,
          action: "CREATED",
          userId: session.user.id,
          details: `${processNumber} numaralı ${template.name} süreci başlatıldı.`,
          ipAddress: (req as any).ip || req.headers.get("x-forwarded-for") || "127.0.0.1"
        }
      });

      for (let i = 0; i < template.steps.length; i++) {
        const step = template.steps[i];
        const config = !isTeknopark ? stepConfigurations?.[step.id] : null;
        const isSkipped = config?.skipped === true;

        let initialStatus = "NOT_STARTED";
        if (isSkipped) {
          initialStatus = "SKIPPED";
        } else if (i === firstActiveIndex) {
          initialStatus = "PENDING_APPROVAL";
        }

        const stepInstance = await tx.workflowStepInstance.create({
          data: {
            workflowInstanceId: instance.id,
            stepTemplateId: step.id,
            status: initialStatus
          }
        });

        if (isSkipped) continue;

        let targetAssignees: { userId: string; role: string }[] = [];
        if (!isTeknopark && config?.userId) {
          const customUser = usersMap.get(config.userId);
          if (customUser && isMelisYilmazInTeknopark(customUser)) {
            throw new Error("Melis Yılmaz Teknopark A.Ş. süreçlerinde sorumlu olamaz.");
          }
          targetAssignees = [
            { userId: config.userId, role: "APPROVER" },
            { userId: config.userId, role: "EXECUTOR" }
          ];
        } else {
          targetAssignees = defaultAssignees.map(a => ({ userId: a.userId, role: a.role }));
          if (targetAssignees.length === 0 && companyAdmin) {
            targetAssignees = [{ userId: companyAdmin.id, role: "APPROVER" }, { userId: companyAdmin.id, role: "EXECUTOR" }];
          }
        }

        if (isTeknopark) {
          targetAssignees = targetAssignees.filter(ta => {
            const u = usersMap.get(ta.userId);
            return u ? !isMelisYilmazInTeknopark(u) : true;
          });
        }

        for (const assignee of targetAssignees) {
          const user = usersMap.get(assignee.userId);
          if (!user) continue;

          await tx.stepAssignee.create({
            data: { stepInstanceId: stepInstance.id, userId: assignee.userId, role: assignee.role }
          });

          const tokenString = crypto.randomBytes(32).toString('hex');
          await tx.workflowToken.create({
            data: {
              stepInstanceId: stepInstance.id,
              userId: assignee.userId,
              token: tokenString,
              expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
          });

          if (i === firstActiveIndex && emailTpl) {
            const actionUrl = `/workflow/action?token=${tokenString}`;
            const subject = emailTpl.subject
              .replace(/{{employee_name}}/g, `${employee.firstName} ${employee.lastName}`)
              .replace(/{{workflow_name}}/g, template.name);
            
            const body = emailTpl.body
              .replace(/{{recipient_name}}/g, user.username || "Yetkili")
              .replace(/{{employee_name}}/g, `${employee.firstName} ${employee.lastName}`)
              .replace(/{{workflow_name}}/g, template.name)
              .replace(/{{step_name}}/g, step.questionText)
              .replace(/{{step_instruction}}/g, assignee.role === "APPROVER" ? (step.approverDescription || "") : (step.executorDescription || ""))
              .replace(/{{action_url}}/g, actionUrl);

            await tx.emailQueue.create({
              data: {
                tenantId: employee.tenantId,
                to: user.email || "",
                subject,
                body,
                status: "PENDING"
              }
            });

            if (!previewEmail) {
              previewEmail = { to: user.email || "", subject, body };
            }
          }
        }
      }

      if (allSkipped) {
        const updateData: any = {};
        let changeType = "MOVEMENT";
        let oldValue = "";
        let newValue = "";

        if (targetTitle && targetTitle !== employee.title) {
          updateData.title = targetTitle;
          changeType = "POSITION";
          oldValue = employee.title || "";
          newValue = targetTitle;
        }

        if (targetDepartment && targetDepartment !== employee.department) {
          updateData.department = targetDepartment;
          changeType = "DEPARTMENT";
          oldValue = employee.department || "";
          newValue = targetDepartment;
        }

        if (Object.keys(updateData).length > 0) {
          await tx.employee.update({
            where: { id: employee.id },
            data: updateData
          });

          await tx.employeeJobHistory.create({
            data: {
              employeeId: employee.id,
              changeType,
              oldValue,
              newValue,
              effectiveDate: movementDate ? new Date(movementDate) : new Date(),
              notes: `${processNumber} nolu süreç ile güncellendi (Tüm adımlar atlandı).`,
              changedById: session.user.id
            }
          });
        }
      }

      return { instance, previewEmail };
    }, {
      timeout: 10000
    });

    if (result.previewEmail?.to && result.instance) {
      void fireWorkflowRequestSubmitted(
        {
          tenantId: employee.tenantId,
          instanceId: result.instance.id,
          employee: {
            firstName: employee.firstName,
            lastName: employee.lastName,
            email: employee.email,
            department: employee.department,
          },
          workflowName: template.name,
          movementType: template.type || type || "Hareket",
          extra: {
            from_department: employee.department || "",
            to_department: targetDepartment || "",
          },
        },
        result.previewEmail.to
      );
    }

    return NextResponse.json({ success: true, instance: result.instance, previewEmail: result.previewEmail });
  } catch (error: any) {
    console.error("[Workflow Trigger] FATAL ERROR:", error);
    return NextResponse.json({ error: error.message || "Bir hata oluştu" }, { status: 500 });
  }
}