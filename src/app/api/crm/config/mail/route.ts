import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;

  try {
    // Get tenant-specific templates
    let templates = await (prisma as any).crmMailTemplate.findMany({
      where: { tenantId }
    });

    // If no tenant templates, get global ones
    if (templates.length === 0) {
      templates = await (prisma as any).crmMailTemplate.findMany({
        where: { tenantId: null }
      });
    }

    return NextResponse.json(templates);
  } catch (error) {
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  const tenantId = (session.user as any).tenantId;
  const templates = await req.json();

  try {
    for (const t of templates) {
      await (prisma as any).crmMailTemplate.upsert({
        where: {
          tenantId_type: {
            tenantId,
            type: t.type
          }
        },
        update: {
          subject: t.subject,
          body: t.body,
          isActive: t.isActive
        },
        create: {
          tenantId,
          type: t.type,
          subject: t.subject,
          body: t.body,
          isActive: t.isActive
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as any).message }, { status: 500 });
  }
}
