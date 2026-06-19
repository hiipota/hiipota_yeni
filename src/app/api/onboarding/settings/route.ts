import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { resolveManagedTenantId } from "@/lib/tenant-auth";

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const scope = await resolveManagedTenantId(session, searchParams.get("tenantId"), async () => {
    const firstTenant = await prisma.tenant.findFirst({ select: { id: true } });
    return firstTenant?.id || null;
  });
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }
  const tenantId = scope.tenantId;

  try {
    const globalTemplates = await (prisma as any).onboardingDocumentTemplate.findMany();
    const tenantSettings = await (prisma as any).onboardingDocumentSetting.findMany({ where: { tenantId } });
    const customDocs = await (prisma as any).customOnboardingDocument.findMany({ where: { tenantId } });
    const mailTemplates = await (prisma as any).personnelMailTemplate.findMany({ where: { tenantId } });
    
    let generalSetting = await (prisma as any).onboardingGeneralSetting.findUnique({ where: { tenantId } });
    if (!generalSetting) {
      generalSetting = await (prisma as any).onboardingGeneralSetting.create({ data: { tenantId } });
    }

    const templatesWithSettings = globalTemplates.map((tpl: any) => {
      const setting = tenantSettings.find((s: any) => s.templateId === tpl.id);
      return {
        ...tpl,
        status: setting ? setting.status : "MANDATORY",
        order: setting ? setting.order : 0,
        customDescription: setting ? setting.customDescription : tpl.description,
        hasExpiry: setting ? setting.hasExpiry : false,
        expiryWarningDays: setting ? setting.expiryWarningDays : 15,
        isCustom: false,
        isArchived: setting ? setting.status === "NOT_REQUIRED" : false
      };
    });

    const formattedCustomDocs = customDocs.map((doc: any) => ({
      ...doc,
      isCustom: true,
      isArchived: doc.status === "NOT_REQUIRED"
    }));

    const unifiedDocuments = [...templatesWithSettings, ...formattedCustomDocs].sort((a, b) => a.order - b.order);

    return NextResponse.json({
      documents: unifiedDocuments,
      mailTemplates: mailTemplates,
      generalSetting: generalSetting
    });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role))
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const scope = await resolveManagedTenantId(session, searchParams.get("tenantId"), async () => {
    const firstTenant = await prisma.tenant.findFirst({ select: { id: true } });
    return firstTenant?.id || null;
  });
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }
  const tenantId = scope.tenantId;

  try {
    const { documents } = await req.json();

    const syncMandatoryDoc = async (tenantId: string, isCustom: boolean, docId: string) => {
      const docIdField = isCustom ? "customDocumentId" : "templateId";
      const employees = await (prisma as any).employee.findMany({ where: { tenantId } });
      for (const emp of employees) {
         const exists = await (prisma as any).employeeOnboardingFile.findFirst({
            where: { employeeId: emp.id, [docIdField]: docId }
         });
         if (!exists) {
            await (prisma as any).employeeOnboardingFile.create({
               data: {
                  employeeId: emp.id,
                  [docIdField]: docId,
                  status: "PENDING",
                  note: "Otomatik zorunlu atama"
               }
            });
         }
      }
    };


    if (documents && Array.isArray(documents)) {
      for (const doc of documents) {
        if (doc.isCustom) {
           if (doc.id.startsWith("new_")) {
              await (prisma as any).customOnboardingDocument.create({
                 data: {
                   tenantId,
                   name: doc.name,
                   description: doc.description || "",
                   status: doc.isArchived ? "NOT_REQUIRED" : doc.status,
                   order: doc.order,
                   hasExpiry: doc.hasExpiry,
                   expiryWarningDays: doc.expiryWarningDays
                 }
              });
           } else {
              await (prisma as any).customOnboardingDocument.update({
                 where: { id: doc.id },
                 data: {
                   name: doc.name,
                   description: doc.description || "",
                   status: doc.isArchived ? "NOT_REQUIRED" : doc.status,
                   order: doc.order,
                   hasExpiry: doc.hasExpiry,
                   expiryWarningDays: doc.expiryWarningDays
                 }
              });
           }
        } else {
           const existingSetting = await (prisma as any).onboardingDocumentSetting.findFirst({
             where: { tenantId, templateId: doc.id }
           });
           
           if (existingSetting) {
              await (prisma as any).onboardingDocumentSetting.update({
                 where: { id: existingSetting.id },
                 data: {
                   status: doc.isArchived ? "NOT_REQUIRED" : doc.status,
                   order: doc.order,
                   customDescription: doc.customDescription || doc.description,
                   hasExpiry: doc.hasExpiry,
                   expiryWarningDays: doc.expiryWarningDays
                 }
              });
           } else {
              await (prisma as any).onboardingDocumentSetting.create({
                 data: {
                   tenantId,
                   templateId: doc.id,
                   status: doc.isArchived ? "NOT_REQUIRED" : doc.status,
                   order: doc.order,
                   customDescription: doc.customDescription || doc.description,
                   hasExpiry: doc.hasExpiry,
                   expiryWarningDays: doc.expiryWarningDays
                 }
              });
           }
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Settings POST error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
