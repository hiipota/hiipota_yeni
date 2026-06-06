import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 1. Fetch all tenants
    const tenants = await (prisma as any).tenant.findMany({
      select: { id: true, name: true },
      // No order by in DB since prisma sqlite doesn't sort TR well natively, we sort in memory
    });

    // 2. Fetch all global templates (Ordered by createdAt for default system order)
    tenants.sort((a: any, b: any) => a.name.localeCompare(b.name, "tr-TR"));

    const templates = await (prisma as any).onboardingDocumentTemplate.findMany({
      orderBy: { createdAt: 'asc' }
    });

    // 3. Fetch all tenant settings for these templates
    const settings = await (prisma as any).onboardingDocumentSetting.findMany();

    // 4. Fetch all custom documents
    const customDocsRaw = await (prisma as any).customOnboardingDocument.findMany();

    // 5. Build unique custom templates list sorted alphabetically
    const customTemplateNames = Array.from(new Set(customDocsRaw.map((c: any) => c.name))).sort((a, b) => (a as string).localeCompare(b as string, "tr-TR"));
    const customTemplates = customTemplateNames.map(name => ({ id: `custom_${name}`, name }));

    // Build the matrix data
    const matrix = tenants.map((tenant: any) => {
      // Map settings by templateId
      const tenantSettings: Record<string, string> = {};
      templates.forEach((tpl: any) => {
        const setting = settings.find((s: any) => s.tenantId === tenant.id && s.templateId === tpl.id);
        tenantSettings[tpl.id] = setting ? setting.status : "MANDATORY";
      });

      // Map custom settings by name
      const customSettings: Record<string, string> = {};
      const tenantCustomDocs = customDocsRaw.filter((cd: any) => cd.tenantId === tenant.id);
      tenantCustomDocs.forEach((cd: any) => {
        customSettings[cd.name] = cd.status;
      });

      return {
        tenantId: tenant.id,
        tenantName: tenant.name,
        settings: tenantSettings,
        customSettings: customSettings
      };
    });

    return NextResponse.json({
      templates: templates.map((t: any) => ({ id: t.id, name: t.name })),
      customTemplates,
      matrix
    });

  } catch (error) {
    console.error("Matrix API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any)?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { tenantId, templateId, isCustom, status, templateName } = await req.json();
    if (!tenantId || !status) {
      return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
    }

    if (isCustom) {
      // Find the custom doc for this tenant by name
      const existingDoc = await (prisma as any).customOnboardingDocument.findFirst({
        where: { tenantId, name: templateName }
      });
      if (existingDoc) {
         await (prisma as any).customOnboardingDocument.update({
           where: { id: existingDoc.id },
           data: { status }
         });
      } else {
         // Create it if it doesn't exist but has been defined in another tenant
         // Find a reference to get other properties if needed?
         await (prisma as any).customOnboardingDocument.create({
           data: {
             tenantId,
             name: templateName,
             description: "",
             status: status,
             order: 99,
             hasExpiry: false,
             expiryWarningDays: 15
           }
         });
      }
    } else {
      // Global Template Update
      const existingSetting = await (prisma as any).onboardingDocumentSetting.findFirst({
         where: { tenantId, templateId }
      });

      if (existingSetting) {
         await (prisma as any).onboardingDocumentSetting.update({
           where: { id: existingSetting.id },
           data: { status }
         });
      } else {
         // Find template to get default properties
         const template = await (prisma as any).onboardingDocumentTemplate.findUnique({
           where: { id: templateId }
         });
         await (prisma as any).onboardingDocumentSetting.create({
           data: {
             tenantId,
             templateId,
             status,
             order: 0,
             customDescription: template?.description || "",
             hasExpiry: false,
             expiryWarningDays: 15
           }
         });
      }
    }

    
    // Side Effect: Sync with employees if MANDATORY
    if (status === "MANDATORY") {
      const docIdField = isCustom ? "customDocumentId" : "templateId";
      const targetId = isCustom ? (existingDoc ? existingDoc.id : undefined) : templateId; // If newly created custom doc, we'd need its ID. Let's fix that.
      
      let finalTargetId = targetId;
      if (isCustom && !existingDoc) {
         const newCustomDoc = await (prisma as any).customOnboardingDocument.findFirst({ where: { tenantId, name: templateName } });
         finalTargetId = newCustomDoc?.id;
      }

      if (finalTargetId) {
        const employees = await (prisma as any).employee.findMany({ where: { tenantId } });
        for (const emp of employees) {
           const exists = await (prisma as any).employeeOnboardingFile.findFirst({
              where: { employeeId: emp.id, [docIdField]: finalTargetId }
           });
           if (!exists) {
              await (prisma as any).employeeOnboardingFile.create({
                 data: {
                    employeeId: emp.id,
                    [docIdField]: finalTargetId,
                    status: "PENDING",
                    note: "Otomatik zorunlu atama"
                 }
              });
           }
        }
      }
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Matrix API POST error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
