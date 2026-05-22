import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  try {
    // 1. Get Global Templates
    const globalTemplates = await (prisma as any).onboardingDocumentTemplate.findMany();

    // 2. Get Tenant Specific Settings for these templates
    const tenantSettings = await (prisma as any).onboardingDocumentSetting.findMany({
      where: { tenantId }
    });

    // 3. Get Custom Documents for this tenant
    const customDocs = await (prisma as any).customOnboardingDocument.findMany({
      where: { tenantId }
    });

    // 4. Get Mail Templates
    const mailTemplates = await (prisma as any).personnelMailTemplate.findMany({
      where: { tenantId }
    });

    // 5. Get Checklist Templates (we'll use a specific type or custom logic if needed, for now mock/placeholder)
    // In a real app, you might have a dedicated Template table for tasks too.

    // 6. Get General Settings
    let generalSetting = await (prisma as any).onboardingGeneralSetting.findUnique({
      where: { tenantId }
    });

    if (!generalSetting) {
      generalSetting = await (prisma as any).onboardingGeneralSetting.create({
        data: { tenantId }
      });
    }

    // Merge global templates with tenant settings
    const templatesWithSettings = globalTemplates.map((tpl: any) => {
      const setting = tenantSettings.find((s: any) => s.templateId === tpl.id);
      return {
        ...tpl,
        status: setting ? setting.status : "MANDATORY" // Default to Mandatory if not set
      };
    });

    return NextResponse.json({
      globalTemplates: templatesWithSettings,
      customDocuments: customDocs,
      mailTemplates: mailTemplates,
      generalSetting: generalSetting
    });
  } catch (error) {
    console.error("Onboarding Settings Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 403 });

  const body = await req.json();
  const { globalSettings, customDocs, mailTemplates, generalSetting } = body;

  try {
    // Update global settings
    for (const s of globalSettings) {
      await (prisma as any).onboardingDocumentSetting.upsert({
        where: { tenantId_templateId: { tenantId, templateId: s.templateId } },
        update: { status: s.status },
        create: { tenantId, templateId: s.templateId, status: s.status }
      });
    }

    // Handle custom docs
    if (customDocs) {
        for (const cd of customDocs) {
            if (cd.id && !cd.id.toString().startsWith("new-")) {
                await (prisma as any).customOnboardingDocument.update({
                    where: { id: cd.id },
                    data: { 
                      name: cd.name, 
                      description: cd.description, 
                      status: cd.status
                    }
                });
            } else {
                await (prisma as any).customOnboardingDocument.create({
                    data: { 
                      tenantId, 
                      name: cd.name, 
                      description: cd.description, 
                      status: cd.status 
                    }
                });
            }
        }
    }

    // Handle Mail Templates
    if (mailTemplates) {
      for (const mail of mailTemplates) {
        await (prisma as any).personnelMailTemplate.upsert({
          where: { tenantId_type: { tenantId, type: mail.type } },
          update: { subject: mail.subject, body: mail.body },
          create: { tenantId, type: mail.type, subject: mail.subject, body: mail.body }
        });
      }
    }

    // Handle General Settings
    if (generalSetting) {
      await (prisma as any).onboardingGeneralSetting.update({
        where: { tenantId },
        data: {
          enableCultureSurvey: generalSetting.enableCultureSurvey,
          enableHardwareInventory: generalSetting.enableHardwareInventory,
          videoTrackingEnabled: generalSetting.videoTrackingEnabled
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Onboarding Settings Post Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
