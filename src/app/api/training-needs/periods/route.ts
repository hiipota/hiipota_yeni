import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// Sorumlu kontrolü helper'ı
async function hasPeriodAccess(session: any, tenantId: string) {
  if (session.user.role === "SUPER_ADMIN") return true;
  if (session.user.role === "COMPANY_ADMIN" && session.user.tenantId === tenantId) return true;
  
  // Modül Yetkilisi Kontrolü
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (tenant && tenant.moduleManagers) {
    try {
      const managers = JSON.parse(tenant.moduleManagers);
      const userEmployeeId = session.user.employeeId || "";
      if (managers["training-needs"] && managers["training-needs"].includes(userEmployeeId)) {
        return true;
      }
    } catch (e) {}
  }
  return false;
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Tenant ID is required" }, { status: 400 });
    }

    const periods = await prisma.trainingNeedsPeriod.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { responses: true }
        }
      }
    });

    return NextResponse.json(periods);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { 
      name, startDate, endDate, scope, scopeValue, 
      priorityTypes, managerDescription, reminderInterval, participationStatus, tenantId 
    } = body;

    const activeTenantId = session.user.role === "SUPER_ADMIN" ? tenantId : session.user.tenantId;
    if (!activeTenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    const hasAccess = await hasPeriodAccess(session, activeTenantId);
    if (!hasAccess) return NextResponse.json({ error: "Access Denied" }, { status: 403 });

    // Dönem oluştur
    const period = await prisma.trainingNeedsPeriod.create({
      data: {
        tenantId: activeTenantId,
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        scope,
        scopeValue: typeof scopeValue === 'string' ? scopeValue : JSON.stringify(scopeValue || []),
        priorityTypes: typeof priorityTypes === 'string' ? priorityTypes : JSON.stringify(priorityTypes || []),
        managerDescription,
        reminderInterval: parseInt(reminderInterval) || 5,
        participationStatus,
        status: "DRAFT"
      }
    });

    // Audit Log kaydet
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: activeTenantId,
        userId: session.user.id,
        action: "CREATE_PERIOD",
        details: JSON.stringify({ periodId: period.id, name: period.name })
      }
    });

    return NextResponse.json(period);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { id, status } = body;

    const period = await prisma.trainingNeedsPeriod.findUnique({ where: { id } });
    if (!period) return NextResponse.json({ error: "Period not found" }, { status: 404 });

    const hasAccess = await hasPeriodAccess(session, period.tenantId);
    if (!hasAccess) return NextResponse.json({ error: "Access Denied" }, { status: 403 });

    const oldStatus = period.status;
    const updatedPeriod = await prisma.trainingNeedsPeriod.update({
      where: { id },
      data: { status }
    });

    // Eğer süreç ACTIVE olduysa bildirimleri ve mailleri tetikle
    if (status === "ACTIVE" && oldStatus !== "ACTIVE") {
      // Kapsama uyan personelleri seç
      let employees = [];
      if (period.scope === "ALL") {
        employees = await prisma.employee.findMany({
          where: { tenantId: period.tenantId, employmentStatus: "ACTIVE" }
        });
      } else {
        const scopeVals = JSON.parse(period.scopeValue);
        if (period.scope === "DEPARTMENT") {
          employees = await prisma.employee.findMany({
            where: { tenantId: period.tenantId, employmentStatus: "ACTIVE", department: { in: scopeVals } }
          });
        } else if (period.scope === "LOCATION") {
          employees = await prisma.employee.findMany({
            where: { tenantId: period.tenantId, employmentStatus: "ACTIVE", address: { contains: scopeVals[0] || "" } } // Basit filtreleme
          });
        } else if (period.scope === "TITLE") {
          employees = await prisma.employee.findMany({
            where: { tenantId: period.tenantId, employmentStatus: "ACTIVE", title: { in: scopeVals } }
          });
        } else {
          employees = await prisma.employee.findMany({
            where: { tenantId: period.tenantId, employmentStatus: "ACTIVE" }
          });
        }
      }

      // Sistem Notification ve Mail Queue ekle
      const tenantInfo = await prisma.tenant.findUnique({ where: { id: period.tenantId } });
      const companyName = tenantInfo?.name || "Şirketimiz";

      for (const emp of employees) {
        if (!emp.userId) continue;

        // Dashboard Notification
        await prisma.notification.create({
          data: {
            userId: emp.userId,
            title: "Eğitim İhtiyaç Analizi Süreci Başladı",
            content: `${period.name} süreci başlamıştır. Lütfen formunuzu tamamlayın.`,
            type: "WARNING",
            link: "/panel/training-needs"
          }
        });

        // Mail Queue
        await prisma.emailQueue.create({
          data: {
            tenantId: period.tenantId,
            userId: emp.userId,
            to: emp.email,
            subject: `${companyName} Eğitim İhtiyaç Analizi Süreci Başladı`,
            body: `Merhaba ${emp.firstName} ${emp.lastName},\n\n${period.name} kapsamındaki Eğitim İhtiyaç Analizi süreci başlamıştır.\n\nİşinizde ihtiyaç duyduğunuz eğitim gelişim alanlarını sisteme girmeniz beklenmektedir.\n\nSon Katılım Tarihi: ${period.endDate.toLocaleDateString()}\n\nTeşekkür ederiz.\nİnsan Kaynakları Departmanı`,
            status: "PENDING"
          }
        });
      }
    }

    // Audit Log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: period.tenantId,
        userId: session.user.id,
        action: "UPDATE_PERIOD_STATUS",
        details: JSON.stringify({ periodId: period.id, oldStatus, newStatus: status })
      }
    });

    return NextResponse.json(updatedPeriod);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
