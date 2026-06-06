import { prisma } from "./prisma";

export async function getOnboardingTracking(tenantId: string | null | undefined) {
  if (!tenantId) return { employees: [], mandatoryTemplates: [] };
  try {
    // 1. Tüm çalışanları getir
    const employees = await prisma.employee.findMany({
      where: { tenantId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        department: true,
        title: true,
        email: true,
        hireDate: true,
      },
    });

    if (employees.length === 0) return { employees: [], mandatoryTemplates: [] };

    // 2. Çalışanlara ait onboarding dosyalarını getir
    const onboardingFiles = await (prisma as any).employeeOnboardingFile.findMany({
      where: { employeeId: { in: employees.map((e) => e.id) } },
    });

    // 3. Tenant ayarlarını getir
    const globalSettings = await (prisma as any).onboardingDocumentSetting.findMany({
      where: { tenantId },
    });
    const customDocs = await (prisma as any).customOnboardingDocument.findMany({
      where: { tenantId },
    });

    // 4. Global şablonları getir
    const templates = await (prisma as any).onboardingDocumentTemplate.findMany();

    // Hangi kolonlar görünecek?
    // MANDATORY ve OPTIONAL olanlar her zaman görünür.
    // NOT_REQUIRED veya isArchived olanlar, ancak en az bir personelde APPROVED ise görünür.
    const allTemplates = [];

    for (const s of globalSettings) {
      const tpl = templates.find((t: any) => t.id === s.templateId);
      if (!tpl) continue;
      
      const isVisible = s.status === "MANDATORY" || s.status === "OPTIONAL" || 
        onboardingFiles.some((f: any) => f.templateId === s.templateId && f.status === "APPROVED");

      if (isVisible) {
        allTemplates.push({
          id: s.templateId,
          name: s.customDescription || tpl.name || "Bilinmeyen Şablon",
          category: tpl.category || "ALL",
          status: s.status,
          order: s.order || 0,
          hasExpiry: s.hasExpiry || false,
          isCustom: false,
          isArchived: s.status === "NOT_REQUIRED"
        });
      }
    }

    for (const cd of customDocs) {
      const isVisible = (!cd.isArchived && (cd.status === "MANDATORY" || cd.status === "OPTIONAL")) ||
        onboardingFiles.some((f: any) => f.customDocumentId === cd.id && f.status === "APPROVED");

      if (isVisible) {
        allTemplates.push({
          id: cd.id,
          name: cd.name || "Bilinmeyen Belge",
          category: "CUSTOM",
          status: cd.status,
          order: cd.order || 0,
          hasExpiry: cd.hasExpiry || false,
          isCustom: true,
          isArchived: cd.isArchived || cd.status === "NOT_REQUIRED"
        });
      }
    }

    // Order'a göre sırala
    allTemplates.sort((a, b) => a.order - b.order);

    // Zorunlu (MANDATORY) evrakların ID'leri (Progress hesaplamak için)
    const mandatoryIds = allTemplates.filter(t => t.status === "MANDATORY" && !t.isArchived).map(t => t.id);
    const totalMandatory = mandatoryIds.length;

    // 5. Her çalışan için gönderilen hatırlatma mail sayısını getir
    const reminderEmails = await (prisma as any).emailQueue.findMany({
      where: {
        tenantId,
        subject: { contains: "Hatırlatma" }
      },
      select: { to: true }
    });
    const emailCounts: Record<string, number> = {};
    reminderEmails.forEach((mail: any) => {
      emailCounts[mail.to.toLowerCase()] = (emailCounts[mail.to.toLowerCase()] || 0) + 1;
    });

    // Her çalışan için ilerleme hesapla
    const results = employees.map((emp) => {
      const empFiles = onboardingFiles.filter(
        (f: any) => f.employeeId === emp.id
      );

      // Dosyaları zenginleştir
      const enrichedFiles = empFiles.map((f: any) => {
        const tpl = templates.find((t: any) => t.id === f.templateId);
        const custom = customDocs.find(
          (cd: any) => cd.id === f.customDocumentId
        );
        
        // Expiry check
        let isExpired = false;
        if (f.expiryDate && new Date(f.expiryDate) < new Date()) {
            isExpired = true;
        }

        return {
          id: f.id,
          templateId: f.templateId || null,
          customDocumentId: f.customDocumentId || null,
          name: tpl?.name || custom?.name || "Bilinmeyen Belge",
          category: tpl?.category || "CUSTOM",
          status: isExpired && f.status === "APPROVED" ? "EXPIRED" : f.status,
          fileUrl: f.fileUrl || null,
          note: f.note || null,
          receivedAt: f.receivedAt || null,
          ocrData: f.ocrData || null,
          expiryDate: f.expiryDate || null,
          isExpired
        };
      });

      const completedMandatory = enrichedFiles.filter(
        (f: any) => (mandatoryIds.includes(f.templateId) || mandatoryIds.includes(f.customDocumentId)) 
          && f.status === "APPROVED" // if it was EXPIRED, status is overwritten to EXPIRED in enrichedFiles, so it fails here, exactly what we want!
      ).length;

      const progress =
        totalMandatory > 0
          ? Math.round((completedMandatory / totalMandatory) * 100)
          : 100;

      const reminderCount = progress === 100 ? 0 : (emailCounts[emp.email.toLowerCase()] || 0);

      return {
        id: emp.id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        department: emp.department,
        title: emp.title,
        email: emp.email,
        hireDate: emp.hireDate,
        progress,
        totalDocs: totalMandatory,
        completedDocs: completedMandatory,
        status: progress === 100 ? "COMPLETED" : "IN_PROGRESS",
        files: enrichedFiles,
        reminderCount,
      };
    });

    return { employees: results, mandatoryTemplates: allTemplates };
  } catch (error) {
    console.error("getOnboardingTracking error:", error);
    return { employees: [], mandatoryTemplates: [] };
  }
}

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
