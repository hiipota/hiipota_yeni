import { PrismaClient } from "@prisma/client";
import { initializeOnboardingDocuments } from "./src/lib/onboarding";

const prisma = new PrismaClient();

async function test() {
  try {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
      console.log("No tenant found.");
      return;
    }
    
    // Make sure we have at least one mandatory setting
    let settings = await prisma.onboardingDocumentSetting.findFirst({ where: { tenantId: tenant.id, status: "MANDATORY" } });
    if (!settings) {
       const template = await prisma.onboardingDocumentTemplate.findFirst();
       if(template) {
          settings = await prisma.onboardingDocumentSetting.create({
              data: { tenantId: tenant.id, templateId: template.id, status: "MANDATORY" }
          });
       }
    }

    const emp = await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        firstName: "Check",
        lastName: "Test",
        email: "check_onboarding_" + Date.now() + "@example.com",
      }
    });

    console.log("Created employee:", emp.id);

    await initializeOnboardingDocuments(tenant.id, [emp.id]);

    const docs = await prisma.employeeOnboardingFile.findMany({
        where: { employeeId: emp.id }
    });

    console.log(`Verification OK: Employee ${emp.id} has ${docs.length} pending docs created automatically!`);
    console.log("Status of first doc:", docs[0]?.status);

  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

test();
