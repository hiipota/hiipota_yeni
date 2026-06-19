
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;

  const [delegations, standardReasons, rawMailTemplates] = await Promise.all([
    prisma.approvalDelegation.findMany({
      where: { tenantId },
      include: {
        fromEmployee: { select: { firstName: true, lastName: true } },
        toEmployee: { select: { firstName: true, lastName: true } }
      }
    }),
    prisma.standardRejectionReason.findMany({
      where: {
        OR: [ { tenantId: null }, { tenantId } ]
      }
    }),
    prisma.approvalMailTemplate.findMany({
      where: {
        OR: [ { tenantId: null }, { tenantId } ]
      }
    })
  ]);

  // Priority logic: Use tenant-specific template if available, else global
  const mailTemplates = rawMailTemplates.reduce((acc: any[], current) => {
    const existing = acc.find(t => t.type === current.type);
    if (!existing) {
      acc.push(current);
    } else if (current.tenantId === tenantId) {
      // Replace global with tenant-specific
      const idx = acc.findIndex(t => t.type === current.type);
      acc[idx] = current;
    }
    return acc;
  }, []);

  return NextResponse.json({ delegations, standardReasons, mailTemplates });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;
  const body = await req.json();
  const { type, templates, standardReasons } = body;

  if (type === 'TEMPLATES' && templates) {
    for (const t of templates) {
      await prisma.approvalMailTemplate.upsert({
        where: { tenantId_type: { tenantId, type: t.type } },
        update: { subject: t.subject, body: t.body, isActive: t.isActive },
        create: { ...t, tenantId }
      });
    }
    return NextResponse.json({ success: true });
  }

  if (type === 'STANDARD_REASONS' && standardReasons) {
    // Sync standard reasons (simplified: delete and re-create for the tenant)
    await prisma.standardRejectionReason.deleteMany({ where: { tenantId } });
    await prisma.standardRejectionReason.createMany({
      data: standardReasons.map((r: any) => ({ ...r, tenantId }))
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
