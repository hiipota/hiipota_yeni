import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logLeaveAction } from "@/lib/leave-audit";

const MAIL_TYPES = ["REQUEST_SUBMITTED", "HR_NOTIFICATION", "MANAGER_APPROVED", "FINAL_APPROVAL", "REMINDER", "MISSING_FORM", "EMPLOYEE_REQUEST_CREATED"];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Tenant bulunamadı" }, { status: 400 });

    // Get company specific templates
    const companyTemplates = await prisma.leaveMailTemplate.findMany({
      where: { tenantId }
    });

    // Get global templates for missing types
    const missingTypes = MAIL_TYPES.filter(type => !companyTemplates.find(t => t.type === type));
    const globalTemplates = await prisma.leaveMailTemplate.findMany({
      where: { type: { in: missingTypes }, isGlobal: true }
    });

    const allTemplates = [...companyTemplates, ...globalTemplates];

    return NextResponse.json({ templates: allTemplates });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { type, subject, body: content, isActive } = body;

    // Create or update tenant specific template
    const template = await prisma.leaveMailTemplate.upsert({
      where: {
        tenantId_type: { tenantId: tenantId!, type }
      },
      update: { subject, body: content, isActive: true },
      create: { tenantId: tenantId!, type, subject, body: content, isActive: true, isGlobal: false }
    });

    await logLeaveAction(tenantId!, session.user.id, "TEMPLATE_UPDATE", `Mail şablonu güncellendi: ${type}`);

    return NextResponse.json({ template });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

