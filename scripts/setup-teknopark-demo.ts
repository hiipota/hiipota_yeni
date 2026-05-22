import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function run() {
  // Find Tekno Park tenant
  let tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Tekno" } }
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Tekno Park A.Ş.",
        slug: "tekno-park",
        isActive: true
      }
    });
  }

  // Create demo user
  const hashedPassword = await hash("Demo123!", 10);
  
  const existingUser = await prisma.user.findUnique({
    where: { email: "personel.hareketleri@teknopark.com" }
  });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { passwordHash: hashedPassword, role: "COMPANY_ADMIN", tenantId: tenant.id }
    });
    console.log("Updated existing demo user");
  } else {
    await prisma.user.create({
      data: {
        username: "teknopark_ik",
        email: "personel.hareketleri@teknopark.com",
        firstName: "Ahmet",
        lastName: "Yılmaz",
        passwordHash: hashedPassword,
        role: "COMPANY_ADMIN",
        tenantId: tenant.id
      }
    });
    console.log("Created demo user: personel.hareketleri@teknopark.com / Demo123!");
  }

  // Ensure they have the templates initialized (simulate viewing the page)
  const types = ["ONBOARDING", "OFFBOARDING", "INTERNAL"];
  for (const t of types) {
    let tpl = await prisma.workflowTemplate.findFirst({
      where: { tenantId: tenant.id, type: t }
    });

    if (!tpl) {
      const globalTemplate = await prisma.workflowTemplate.findFirst({
        where: { tenantId: null, type: t },
        include: { steps: true }
      });
      if (globalTemplate) {
        tpl = await prisma.workflowTemplate.create({
          data: {
            tenantId: tenant.id,
            name: globalTemplate.name,
            type: globalTemplate.type,
            isActive: true,
            steps: {
              create: globalTemplate.steps.map(s => ({
                questionText: s.questionText,
                description: s.description,
                approverDescription: s.approverDescription,
                executorDescription: s.executorDescription,
                department: s.department,
                order: s.order,
                globalStepId: s.id
              }))
            }
          }
        });
      }
    }
  }

  console.log("Demo setup for Teknopark completed!");
  process.exit(0);
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
