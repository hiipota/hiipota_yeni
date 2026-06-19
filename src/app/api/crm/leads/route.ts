import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { isCompanyLevelAdmin, isSuperAdmin } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const sessionTenantId = (session.user as any).tenantId;
  
  try {
    const user = session.user as any;
    const sessionTenantId = user.tenantId;
    const userId = user.id;

    // Get tenant managers
    const tenant = await (prisma as any).tenant.findUnique({
      where: { id: sessionTenantId },
      select: { moduleManagers: true }
    });
    
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const settings = JSON.parse(tenant?.settingsJson || "{}");
    const crmManagers = Array.isArray(managers.crm) ? managers.crm : [];
    const botEnabled = settings.crmFollowUpBot || false;
    
    // Authorization Check
    const isSuperAdminUser = isSuperAdmin(session);
    const isCompanyAdminUser = isCompanyLevelAdmin(session);
    const isModuleManager = crmManagers.includes(userId);
    const canSeeAll = isSuperAdminUser || isCompanyAdminUser || isModuleManager;

    const crmLeadModel = (prisma as any).crmLead || (prisma as any).CrmLead;
    let leads: any[] = [];
    
    const baseWhere: any = { tenantId: sessionTenantId, isDeleted: false };
    if (!canSeeAll) {
      baseWhere.assignedToId = userId;
    }

    if (crmLeadModel) {
      leads = await crmLeadModel.findMany({
        where: baseWhere,
        include: { 
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
          activities: { take: 1, orderBy: { createdAt: 'desc' } },
          offers: true
        },
        orderBy: { updatedAt: "desc" },
      });
    } else {
      // Raw SQL Fallback logic (omitted for brevity here as per instruction to focus on bot)
      const whereClause = canSeeAll 
        ? `tenantId = ? AND isDeleted = 0` 
        : `tenantId = ? AND isDeleted = 0 AND assignedToId = ?`;
      const queryParams = canSeeAll ? [sessionTenantId] : [sessionTenantId, userId];
      leads = await prisma.$queryRawUnsafe(
        `SELECT * FROM CrmLead WHERE ${whereClause} ORDER BY updatedAt DESC`,
        ...queryParams
      );
    }

    // Apply Follow-up Bot Logic
    const threeDaysAgo = new Date(Date.now() - (3 * 24 * 60 * 60 * 1000));
    const processedLeads = leads.map(l => {
      const lastActivity = l.updatedAt ? new Date(l.updatedAt) : new Date(l.createdAt);
      const isNeglected = botEnabled && 
                         ['NEW', 'CONTACTED', 'PROPOSAL_SENT'].includes(l.status) && 
                         lastActivity < threeDaysAgo;
      return { ...l, isNeglected };
    });

    return NextResponse.json(processedLeads, {
       headers: {
         'x-debug-tenant-id': sessionTenantId
       }
    });
  } catch (error) {
    console.error("CRM Leads API Error:", error);
    const availableModels = Object.keys(prisma).filter(k => !k.startsWith('_') && typeof (prisma as any)[k] === 'object');
    const sampleTenants = await (prisma as any).tenant.findMany({ take: 5, select: { id: true, name: true } }).catch(() => []);
    
    return NextResponse.json({ 
      error: "Internal Server Error", 
      details: (error as any).message,
      sessionTenantId,
      sampleTenants,
      availableModels 
    }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const tenantId = (session.user as any).tenantId;

  const lead = await (prisma as any).crmLead.create({
    data: {
      ...body,
      tenantId,
      assignedToId: body.assignedToId || session.user.id,
    },
  });

  // Log activity
  await prisma.activity.create({
    data: {
      tenantId,
      userId: session.user.id,
      type: "CRM_LEAD_CREATED",
      category: "CRM",
      content: `${lead.companyName} firması için yeni lead oluşturuldu.`,
    },
  });

  return NextResponse.json(lead);
}
