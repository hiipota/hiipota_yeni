const fs = require('fs');

// 1. Modify src/lib/onboarding.ts
let onboarding = fs.readFileSync('src/lib/onboarding.ts', 'utf8');
if (!onboarding.includes('initializeOnboardingDocuments')) {
    onboarding += `

export async function initializeOnboardingDocuments(tenantId: string, employeeIds: string[]) {
  if (!tenantId || employeeIds.length === 0) return;
  try {
    const globalSettings = await (prisma as any).onboardingDocumentSetting.findMany({
      where: { tenantId, status: "MANDATORY" },
    });
    const customDocs = await (prisma as any).customOnboardingDocument.findMany({
      where: { tenantId, status: "MANDATORY" },
    });
    if (globalSettings.length === 0 && customDocs.length === 0) return;

    const newRecords: any[] = [];
    for (const empId of employeeIds) {
      globalSettings.forEach((setting: any) => {
        newRecords.push({ employeeId: empId, templateId: setting.templateId, status: "PENDING" });
      });
      customDocs.forEach((doc: any) => {
        newRecords.push({ employeeId: empId, customDocumentId: doc.id, status: "PENDING" });
      });
    }

    if (newRecords.length > 0) {
      await (prisma as any).employeeOnboardingFile.createMany({
        data: newRecords
      });
    }
  } catch (error) {
    console.error("Error initializing onboarding documents:", error);
  }
}
`;
    fs.writeFileSync('src/lib/onboarding.ts', onboarding);
}

// 2. Modify src/app/api/employees/route.ts
let empRoute = fs.readFileSync('src/app/api/employees/route.ts', 'utf8');
if (!empRoute.includes('initializeOnboardingDocuments')) {
    // Add import
    empRoute = empRoute.replace(
        'import { getServerSession } from "next-auth";',
        'import { getServerSession } from "next-auth";\nimport { initializeOnboardingDocuments } from "@/lib/onboarding";'
    );
    // Add call after employee creation
    empRoute = empRoute.replace(
        'await logActivity({\n      userId: session.user.id,\n      tenantId,\n      action: "CREATE_EMPLOYEE"',
        'await initializeOnboardingDocuments(tenantId, [employee.id]);\n\n    await logActivity({\n      userId: session.user.id,\n      tenantId,\n      action: "CREATE_EMPLOYEE"'
    );
    fs.writeFileSync('src/app/api/employees/route.ts', empRoute);
}

// 3. Modify src/app/api/employees/bulk/route.ts
let bulkRoute = fs.readFileSync('src/app/api/employees/bulk/route.ts', 'utf8');
if (!bulkRoute.includes('initializeOnboardingDocuments')) {
    // Add import
    bulkRoute = bulkRoute.replace(
        'import { sendMail } from "@/lib/mailer";',
        'import { sendMail } from "@/lib/mailer";\nimport { initializeOnboardingDocuments } from "@/lib/onboarding";'
    );
    
    // We need to capture created employee IDs.
    // Replace:
    // await prisma.employee.create({
    //   data: fieldsToSet
    // });
    // results.success++;
    bulkRoute = bulkRoute.replace(
        /await prisma\.employee\.create\(\{\s*data: fieldsToSet\s*\}\);\s*results\.success\+\+;/,
        'const newEmp = await prisma.employee.create({ data: fieldsToSet });\n          results.success++;\n          results.newEmployeeIds = results.newEmployeeIds || [];\n          results.newEmployeeIds.push(newEmp.id);'
    );
    
    // After loop, call initializeOnboardingDocuments
    bulkRoute = bulkRoute.replace(
        '// Kapasite uyar',
        'if (results.newEmployeeIds && results.newEmployeeIds.length > 0) {\n      await initializeOnboardingDocuments(tenantId, results.newEmployeeIds);\n    }\n\n    // Kapasite uyar'
    );
    
    fs.writeFileSync('src/app/api/employees/bulk/route.ts', bulkRoute);
}

console.log("Done");
