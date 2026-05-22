import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  let tenantId = session.user.tenantId;
  const data = await req.json();

  if (session.user.role === "SUPER_ADMIN" && data.tenantId) {
    tenantId = data.tenantId;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant ID belirtilmedi" }, { status: 400 });
  }

  const {
    name,
    templateId,
    startDate,
    endDate,
    criteria, // { departmentIds: [], positionIds: [], employeeIds: [], minSeniorityMonths: number }
  } = data;

  try {
    // 1. Create Period
    const period = await prisma.evalPeriod.create({
      data: {
        tenantId,
        templateId,
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        status: "ACTIVE",
      },
    });

    // 2. Find Employees based on criteria
    const whereClause: any = {
      tenantId,
      employmentStatus: "ACTIVE",
    };

    if (criteria.employeeIds?.length > 0) {
      whereClause.id = { in: criteria.employeeIds };
    } else {
      if (criteria.departmentIds?.length > 0) {
        whereClause.department = { in: criteria.departmentIds };
      }
      if (criteria.positionIds?.length > 0) {
        whereClause.title = { in: criteria.positionIds };
      }
      if (criteria.minSeniorityMonths > 0) {
        const seniorityDate = new Date();
        seniorityDate.setMonth(seniorityDate.getMonth() - criteria.minSeniorityMonths);
        whereClause.hireDate = { lte: seniorityDate };
      }
    }

    const employees = await prisma.employee.findMany({
      where: whereClause,
      select: { id: true, firstManagerId: true, reportingManagerId: true, department: true, title: true },
    });

    // 3. Create Participants (Initial matching)
    const participantsData = [];
    for (const emp of employees) {
      // SELF
      participantsData.push({
        tenantId,
        periodId: period.id,
        evaluateeId: emp.id,
        evaluatorId: emp.id,
        relationship: "SELF",
        status: "PENDING",
      });

      // MANAGER (Reporting Manager)
      if (emp.reportingManagerId) {
        participantsData.push({
          tenantId,
          periodId: period.id,
          evaluateeId: emp.id,
          evaluatorId: emp.reportingManagerId,
          relationship: "MANAGER",
          status: "PENDING",
        });
      }
      
      // Note: Subordinates, Peers and External will be chosen by the employee in the next step
    }

    if (participantsData.length > 0) {
      await prisma.evalParticipant.createMany({
        data: participantsData,
      });
    }

    // 4. Log Bulk History
    await prisma.bulkEvaluationHistory.create({
      data: {
        tenantId,
        criteria: JSON.stringify(criteria),
        count: employees.length,
        initiatedBy: session.user.id,
      },
    });

    // 5. Create Notifications for Employees to choose participants
    const notificationData = employees.map(emp => ({
      tenantId,
      userId: emp.id, // Assuming user ID matches employee ID or is linked. In this system they seem separate.
      title: "Yeni Değerlendirme Süreci Başladı",
      content: `${name} için katılımcılarınızı seçmeniz beklenmektedir.`,
      link: `/panel/performance/360/selection/${period.id}`,
    }));

    // Find user IDs for these employees
    const employeeEmails = await prisma.employee.findMany({
      where: { id: { in: employees.map(e => e.id) } },
      select: { id: true, email: true }
    });
    
    const users = await prisma.user.findMany({
      where: { email: { in: employeeEmails.map(e => e.email) }, tenantId },
      select: { id: true, email: true }
    });

    const portalNotifications = users.map(user => ({
      tenantId,
      userId: user.id,
      title: "360° Değerlendirme Başladı",
      content: `${name} süreci için katılımcılarınızı belirleyin.`,
      link: `/panel/performance/360/selection/${period.id}`,
    }));

    if (portalNotifications.length > 0) {
      await prisma.evalPortalNotification.createMany({
        data: portalNotifications,
      });
    }

    return NextResponse.json({ success: true, periodId: period.id, count: employees.length });
  } catch (error) {
    console.error("360 Initiate Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
