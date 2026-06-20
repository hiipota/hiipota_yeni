import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import {
  fireWorkflowRequestSubmitted,
  fireWorkflowApproved,
  fireWorkflowRejected,
} from "@/lib/mail-studio/workflow-mail";

// Token ile form verilerini getir
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const tokenString = searchParams.get("token");

  if (!tokenString) {
    return NextResponse.json({ error: "Token bulunamadı" }, { status: 400 });
  }

  const token = await prisma.workflowToken.findUnique({
    where: { token: tokenString },
    include: {
      stepInstance: {
        include: {
          stepTemplate: true,
          workflowInstance: {
            include: {
              employee: { select: { firstName: true, lastName: true, department: true } },
              workflowTemplate: { select: { name: true, type: true } }
            }
          }
        }
      },
      user: { select: { id: true, username: true, email: true } }
    }
  });

  if (!token) {
    return NextResponse.json({ error: "Geçersiz token" }, { status: 404 });
  }

  if (token.used) {
    return NextResponse.json({ error: "Bu link daha önce kullanılmış." }, { status: 400 });
  }

  if (new Date() > token.expiresAt) {
    return NextResponse.json({ error: "Bu linkin süresi dolmuş." }, { status: 400 });
  }

  // Kullanıcının bu iş akışındaki tüm adımlarını ve tokenlarını bul (tek tabloda göstermek için)
  const allUserSteps = await prisma.workflowStepInstance.findMany({
    where: {
      workflowInstanceId: token.stepInstance.workflowInstanceId,
      assignees: { some: { userId: token.userId } }
    },
    include: {
      stepTemplate: true,
      assignees: true,
      tokens: {
        where: { userId: token.userId }
      }
    },
    orderBy: { stepTemplate: { order: 'asc' } }
  });

  return NextResponse.json({
    currentStep: token.stepInstance,
    allSteps: allUserSteps,
    user: token.user
  });
}

// Form cevabını kaydet
export async function POST(req: NextRequest) {
  const body = await req.json();
  const { token: tokenString, actionType, answer, note, fileUrl } = body; 

  if (!tokenString || !actionType || !answer) {
    return NextResponse.json({ error: "Eksik parametre" }, { status: 400 });
  }

  const token = await prisma.workflowToken.findUnique({
    where: { token: tokenString }
  });

  if (!token || token.used || new Date() > token.expiresAt) {
    return NextResponse.json({ error: "Geçersiz veya süresi dolmuş token" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const step = await tx.workflowStepInstance.findUnique({
        where: { id: token.stepInstanceId }
      });

      if (!step) throw new Error("Adım bulunamadı");

      const fullInstance = await tx.workflowInstance.findUnique({
        where: { id: step.workflowInstanceId }
      });

      if (actionType === "APPROVAL") {
        if (step.status !== "PENDING_APPROVAL") {
          throw new Error("Bu adım zaten onaylanmış veya farklı bir aşamada.");
        }

        await tx.workflowStepInstance.update({
          where: { id: step.id },
          data: {
            status: answer === "YES" ? "APPROVED" : (answer === "NO" ? "REJECTED" : "PENDING_APPROVAL"),
            approvedById: token.userId,
            approvalAnswer: answer,
            approvalNote: note,
            fileUrl: fileUrl || step.fileUrl,
            approvalDate: new Date()
          }
        });

      } else if (actionType === "EXECUTION") {
        if (step.status !== "APPROVED" && step.status !== "IN_PROGRESS") {
          throw new Error("Bu adım işlem yapmak için uygun durumda değil (önce onaylanmalı).");
        }

        await tx.workflowStepInstance.update({
          where: { id: step.id },
          data: {
            status: answer === "DONE" ? "COMPLETED" : "NOT_COMPLETED",
            executedById: token.userId,
            executionAnswer: answer,
            executionNote: note,
            fileUrl: fileUrl || step.fileUrl,
            executionDate: new Date()
          }
        });
      }

      await tx.workflowToken.update({
        where: { id: token.id },
        data: { used: true }
      });

      await tx.workflowActionLog.create({
        data: {
          tenantId: fullInstance?.tenantId,
          entityType: "WORKFLOW_STEP_INSTANCE",
          entityId: step.id,
          action: actionType,
          userId: token.userId,
          details: JSON.stringify({ answer, note, fileUrl }),
          ipAddress: (req as any).ip || req.headers.get("x-forwarded-for") || "127.0.0.1"
        }
      });

      const currentStepInstance = await tx.workflowStepInstance.findUnique({
        where: { id: step.id }
      });

      if (currentStepInstance?.status === "COMPLETED" || currentStepInstance?.status === "NOT_COMPLETED") {
        const templateSteps = await tx.workflowStepTemplate.findMany({
          where: { workflowTemplateId: fullInstance?.workflowTemplateId || "" },
          orderBy: { order: 'asc' }
        });

        let currentIndex = templateSteps.findIndex(ts => ts.id === step.stepTemplateId);
        let nextActiveStepInstance = null;
        let nextStepTemplate = null;

        while (currentIndex !== -1 && currentIndex < templateSteps.length - 1) {
          const possibleNextTemplate = templateSteps[currentIndex + 1];
          const possibleNextInstance = await tx.workflowStepInstance.findFirst({
            where: { 
              workflowInstanceId: step.workflowInstanceId,
              stepTemplateId: possibleNextTemplate.id
            }
          });

          if (possibleNextInstance && possibleNextInstance.status !== "SKIPPED") {
            nextActiveStepInstance = possibleNextInstance;
            nextStepTemplate = possibleNextTemplate;
            break;
          }
          currentIndex++;
        }

        if (nextActiveStepInstance && nextStepTemplate) {
          await tx.workflowStepInstance.update({
            where: { id: nextActiveStepInstance.id },
            data: { status: "PENDING_APPROVAL" }
          });

          const nextAssignees = await tx.stepAssignee.findMany({
            where: { stepInstanceId: nextActiveStepInstance.id },
            include: { user: true }
          });

          for (const assignee of nextAssignees) {
            if (!assignee.user?.email) continue;
            
            if (assignee.userId === token.userId) {
              console.log(`[Email Suppression] Skipping email for user ${assignee.userId} as they are the current performer.`);
              continue;
            }

            let userToken = await tx.workflowToken.findFirst({
              where: { stepInstanceId: nextActiveStepInstance.id, userId: assignee.userId }
            });

            if (!userToken) {
              userToken = await tx.workflowToken.create({
                data: {
                  stepInstanceId: nextActiveStepInstance.id,
                  userId: assignee.userId,
                  token: crypto.randomBytes(32).toString('hex'),
                  expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                }
              });
            }

            const actionUrl = `/movements/action?token=${userToken.token}`;
            
            await tx.emailQueue.create({
              data: {
                tenantId: fullInstance?.tenantId as string,
                to: assignee.user.email,
                subject: `Yeni Personel Süreci Görevi: ${fullInstance?.snapFirstName} ${fullInstance?.snapLastName}`,
                body: `<p>Merhaba ${assignee.user.username},</p>
                       <p><strong>${fullInstance?.snapFirstName} ${fullInstance?.snapLastName}</strong> personeline ait 	ext ${fullInstance?.processNumber || 'Süreç'} kapsamında yeni bir göreviniz var.</p>
                       <p><strong>Görev:</strong> ${nextStepTemplate.questionText}</p>
                       <p><a href="${process.env.NEXTAUTH_URL || ''}${actionUrl}" style="padding: 10px 20px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 5px;">Görevi Görüntüle ve İşlem Yap</a></p>`,
                status: "PENDING"
              }
            });
          }
        }
      }

      const allSteps = await tx.workflowStepInstance.findMany({
        where: { workflowInstanceId: step.workflowInstanceId }
      });

      const allCompleted = allSteps.every(s => 
        (s.id === step.id && actionType === "EXECUTION" && (answer === "DONE" || answer === "NOT_DONE")) || 
        (s.id !== step.id && (s.status === "COMPLETED" || s.status === "NOT_COMPLETED" || s.status === "SKIPPED"))
      );

      if (allCompleted) {
        await tx.workflowInstance.update({
          where: { id: step.workflowInstanceId },
          data: { status: "COMPLETED" }
        });

        if (fullInstance) {
          const emp = await tx.employee.findUnique({ where: { id: fullInstance.employeeId } });
          
          if (emp) {
            const updateData: any = {};
            let changeType = "MOVEMENT";
            let oldValue = "";
            let newValue = "";

            if (fullInstance.targetTitle && fullInstance.targetTitle !== emp.title) {
              updateData.title = fullInstance.targetTitle;
              changeType = "POSITION";
              oldValue = emp.title || "";
              newValue = fullInstance.targetTitle;
            }

            if (fullInstance.targetDepartment && fullInstance.targetDepartment !== emp.department) {
              updateData.department = fullInstance.targetDepartment;
              changeType = "DEPARTMENT";
              oldValue = emp.department || "";
              newValue = fullInstance.targetDepartment;
            }

            if (Object.keys(updateData).length > 0) {
              await tx.employee.update({
                where: { id: emp.id },
                data: updateData
              });

              await tx.employeeJobHistory.create({
                data: {
                  employeeId: emp.id,
                  changeType,
                  oldValue,
                  newValue,
                  effectiveDate: fullInstance.movementDate || new Date(),
                  notes: `${fullInstance.processNumber} nolu süreç ile güncellendi.`,
                  changedById: token.userId
                }
              });
            }
          }
        }
      }

      return { success: true };
    });

    // Mail Stüdyosu — onay/red sonrası bildirim
    if (actionType === "APPROVAL") {
      const ctx = await prisma.workflowToken.findUnique({
        where: { token: tokenString },
        include: {
          stepInstance: {
            include: {
              stepTemplate: true,
              workflowInstance: {
                include: {
                  workflowTemplate: true,
                  employee: {
                    select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                      email: true,
                      department: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
      const inst = ctx?.stepInstance?.workflowInstance;
      const emp = inst?.employee;
      if (inst && emp) {
        const mailCtx = {
          tenantId: inst.tenantId,
          instanceId: inst.id,
          employee: emp,
          workflowName: inst.workflowTemplate?.name || "Personel süreci",
          stepName: ctx?.stepInstance?.stepTemplate?.questionText,
          movementType: inst.workflowTemplate?.type || "Hareket",
        };
        if (answer === "NO" && emp.email) {
          void fireWorkflowRejected(mailCtx, emp.email, note);
        } else if (answer === "YES") {
          const fresh = await prisma.workflowInstance.findUnique({ where: { id: inst.id } });
          if (fresh?.status === "COMPLETED" && emp.email) {
            void fireWorkflowApproved(mailCtx, emp.email);
          } else {
            const nextStep = await prisma.workflowStepInstance.findFirst({
              where: {
                workflowInstanceId: inst.id,
                status: "PENDING_APPROVAL",
              },
              include: {
                assignees: { include: { user: { select: { email: true } } } },
                stepTemplate: true,
              },
            });
            for (const a of nextStep?.assignees || []) {
              if (a.user?.email) {
                void fireWorkflowRequestSubmitted(
                  { ...mailCtx, stepName: nextStep?.stepTemplate?.questionText },
                  a.user.email
                );
              }
            }
          }
        }
      }
    }

    return NextResponse.json(result);

  } catch (error: any) {
    return NextResponse.json({ error: error.message || "İşlem sırasında hata oluştu" }, { status: 400 });
  }
}