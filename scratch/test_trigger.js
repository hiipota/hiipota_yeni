const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const crypto = require('crypto');

async function test() {
  try {
    const employee = await prisma.employee.findFirst({
      include: { tenant: true }
    });
    if (!employee) return console.log("No employee");

    const template = await prisma.workflowTemplate.findFirst({
      where: { isActive: true },
      include: { steps: { where: { isActive: true } } }
    });
    if (!template) return console.log("No template");

    console.log("Testing trigger logic...");
    
    await prisma.$transaction(async (tx) => {
      const instance = await tx.workflowInstance.create({
        data: {
          tenantId: employee.tenantId,
          employeeId: employee.id,
          workflowTemplateId: template.id,
          status: "IN_PROGRESS"
        }
      });
      console.log("Instance created:", instance.id);

      const companyAdmin = await tx.user.findFirst({
        where: { tenantId: employee.tenantId, role: "COMPANY_ADMIN" }
      });
      console.log("Company admin found:", !!companyAdmin);

      for (const [idx, step] of template.steps.entries()) {
        const stepInstance = await tx.workflowStepInstance.create({
          data: {
            workflowInstanceId: instance.id,
            stepTemplateId: step.id,
            status: idx === 0 ? "PENDING_APPROVAL" : "NOT_STARTED"
          }
        });

        const targetAssignees = companyAdmin ? [{ userId: companyAdmin.id, role: "APPROVER" }] : [];

        for (const assignee of targetAssignees) {
          const user = await tx.user.findUnique({ where: { id: assignee.userId } });
          if (!user) throw new Error("Assignee user not found: " + assignee.userId);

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
          console.log("Step processing done for idx", idx);
        }
      }
    });
    console.log("Test success!");
  } catch (e) {
    console.error("Test failed:", e);
  } finally {
    await prisma.$disconnect();
  }
}

test();
