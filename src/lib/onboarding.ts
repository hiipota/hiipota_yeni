import { prisma } from "./prisma";

export async function getOnboardingTracking(tenantId: string | null | undefined) {
  if (!tenantId) return [];
  try {
    // 1. Get All Employees for this tenant
    const employees = await prisma.employee.findMany({
      where: { tenantId },
      select: { id: true, firstName: true, lastName: true, department: true, title: true, email: true }
    });

    if (employees.length === 0) return [];

    // 2. Get Onboarding Files for these employees
    const onboardingFiles = await (prisma as any).employeeOnboardingFile.findMany({
      where: { employeeId: { in: employees.map(e => e.id) } }
    });

    // 3. Get Tenant Settings
    const globalSettings = await (prisma as any).onboardingDocumentSetting.findMany({
      where: { tenantId }
    });
    const customDocs = await (prisma as any).customOnboardingDocument.findMany({
      where: { tenantId }
    });

    const totalMandatory = globalSettings.filter((s: any) => s.status === "MANDATORY").length + 
                           customDocs.filter((cd: any) => cd.status === "MANDATORY").length;

    // 4. Get Global Templates for names
    const templates = await (prisma as any).onboardingDocumentTemplate.findMany();

    // Calculate progress for each employee
    const results = employees.map(emp => {
      const empFiles = onboardingFiles.filter((f: any) => f.employeeId === emp.id);
      
      // Enrich files with template info
      const enrichedFiles = empFiles.map((f: any) => {
        const tpl = templates.find((t: any) => t.id === f.templateId);
        const custom = customDocs.find((cd: any) => cd.id === f.templateId);
        return {
          ...f,
          name: tpl?.name || custom?.name || "Bilinmeyen Belge",
          category: tpl?.category || custom?.category || "ALL"
        };
      });

      const completedMandatory = empFiles.filter((f: any) => f.status === "APPROVED").length;
      const progress = totalMandatory > 0 ? Math.round((completedMandatory / totalMandatory) * 100) : 100;

      return {
        ...emp,
        progress,
        totalDocs: totalMandatory,
        completedDocs: completedMandatory,
        status: progress === 100 ? "COMPLETED" : "IN_PROGRESS",
        files: enrichedFiles
      };
    });

    return results;
  } catch (error) {
    console.error("getOnboardingTracking error:", error);
    return [];
  }
}
