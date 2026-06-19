import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isTenantAdmin } from "@/lib/tenant-auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json([]);

  const { searchParams } = new URL(req.url);
  const section = searchParams.get("section") || "docs";

  try {
    const employee = await prisma.employee.findFirst({ where: { email: session.user.email ?? "", tenantId } });

    switch (section) {
      case "docs":
        const documents = await (prisma as any).consentDocument.findMany({
          where: { 
            OR: [
              { tenantId: null },
              { tenantId }
            ],
            isArchived: false
          },
          include: { history: true }
        });
        const userConsents = employee ? await (prisma as any).userConsent.findMany({ where: { employeeId: employee.id } }) : [];
        return NextResponse.json(documents.map((doc: any) => ({
          ...doc,
          isAccepted: userConsents.some((c: any) => c.consentDocumentId === doc.id && c.isAccepted)
        })));

      case "policies":
        if (isTenantAdmin(session)) {
          return NextResponse.json(await (prisma as any).companyPolicy.findMany({ where: { tenantId } }));
        }
        // Filter by department for regular employees
        return NextResponse.json(await (prisma as any).companyPolicy.findMany({ 
          where: { 
            tenantId,
            isActive: true,
            OR: [
              { targetType: "ALL" },
              { 
                AND: [
                  { targetType: "DEPARTMENTS" },
                  { targetDepartments: { contains: employee?.department || "" } }
                ]
              }
            ]
          } as any
        }));

      case "disciplinary":
        return NextResponse.json(await (prisma as any).disciplinaryAction.findMany({ 
          where: { tenantId },
          include: { employee: true }
        }));

      case "osh":
        return NextResponse.json(await (prisma as any).oshCertificate.findMany({ 
          where: { tenantId },
          include: { employee: true }
        }));

      case "destruction":
        return NextResponse.json(await (prisma as any).dataDestructionRecord.findMany({ where: { tenantId } }));

      case "nda":
        return NextResponse.json(await (prisma as any).ndaDocument.findMany({ where: { tenantId } }));

      case "reports":
        return NextResponse.json(await (prisma as any).auditReport.findMany({ where: { tenantId } }));

      case "matrix":
        return NextResponse.json(await (prisma as any).accessMatrix.findMany({ 
          where: { tenantId },
          include: { employee: true }
        }));

      case "logs":
        return NextResponse.json(await (prisma as any).complianceAuditLog.findMany({ 
          where: { tenantId },
          orderBy: { timestamp: 'desc' }
        }));

      case "settings":
        let settings = await (prisma as any).complianceSettings.findUnique({ where: { tenantId } });
        if (!settings) {
          settings = await (prisma as any).complianceSettings.create({ data: { tenantId } });
        }
        const templates = await (prisma as any).complianceMailTemplates.findMany({ 
          where: { 
            OR: [
              { tenantId: null },
              { tenantId }
            ]
          } 
        });
        return NextResponse.json({ settings, templates });

      default:
        return NextResponse.json([]);
    }
  } catch (err) {
    console.error("Compliance API Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { action, ...data } = body;
  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant not found" }, { status: 400 });

  const employee = await prisma.employee.findFirst({ where: { email: session.user.email ?? "", tenantId } });
  if (!employee && action === "sign") return NextResponse.json({ error: "Employee not found" }, { status: 404 });

  try {
    switch (action) {
      case "sign":
        const { documentId } = data;
        await (prisma as any).userConsent.upsert({
          where: { employeeId_consentDocumentId: { employeeId: employee!.id, consentDocumentId: documentId } },
          update: { isAccepted: true, acceptedAt: new Date(), ipAddress: req.headers.get("x-forwarded-for") || "unknown" },
          create: {
            tenantId,
            employeeId: employee!.id,
            consentDocumentId: documentId,
            isAccepted: true,
            acceptedAt: new Date(),
            ipAddress: req.headers.get("x-forwarded-for") || "unknown"
          }
        });
        
        // Log action with high precision
        await (prisma as any).complianceAuditLog.create({
          data: {
            tenantId,
            action: "DOC_SIGNED",
            details: `Document ${documentId} signed by ${employee!.firstName} ${employee!.lastName}`,
            performedBy: session.user.name || "Unknown",
            ipAddress: req.headers.get("x-forwarded-for") || "unknown",
            timestamp: new Date()
          }
        });
        return NextResponse.json({ success: true });

      case "update_settings":
        await (prisma as any).complianceSettings.upsert({
          where: { tenantId },
          update: { ...data },
          create: { tenantId, ...data }
        });
        return NextResponse.json({ success: true });

      case "update_template":
        const { type, subject, body: templateBody } = data;
        await (prisma as any).complianceMailTemplates.upsert({
          where: { tenantId_type: { tenantId, type } },
          update: { subject, body: templateBody },
          create: { tenantId, type, subject, body: templateBody }
        });
        return NextResponse.json({ success: true });

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (err) {
    console.error("Compliance POST Error:", err);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
