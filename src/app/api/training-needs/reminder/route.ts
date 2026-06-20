import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { notifyTrainingNeedsReminder } from "@/lib/mail-studio/event-mail";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { periodId } = body;

    const period = await prisma.trainingNeedsPeriod.findUnique({ where: { id: periodId } });
    if (!period) return NextResponse.json({ error: "Period not found" }, { status: 404 });
    if (period.status !== "ACTIVE") return NextResponse.json({ error: "Period is not active" }, { status: 400 });

    // Periyodun kapsamındaki aktif personelleri bul
    let targetEmployees = [];
    if (period.scope === "ALL") {
      targetEmployees = await prisma.employee.findMany({
        where: { tenantId: period.tenantId, employmentStatus: "ACTIVE" }
      });
    } else {
      const scopeVals = JSON.parse(period.scopeValue);
      if (period.scope === "DEPARTMENT") {
        targetEmployees = await prisma.employee.findMany({
          where: { tenantId: period.tenantId, employmentStatus: "ACTIVE", department: { in: scopeVals } }
        });
      } else if (period.scope === "TITLE") {
        targetEmployees = await prisma.employee.findMany({
          where: { tenantId: period.tenantId, employmentStatus: "ACTIVE", title: { in: scopeVals } }
        });
      } else {
        targetEmployees = await prisma.employee.findMany({
          where: { tenantId: period.tenantId, employmentStatus: "ACTIVE" }
        });
      }
    }

    // Zaten dolduranları bul
    const filledResponses = await prisma.trainingNeedsResponse.findMany({
      where: { periodId, status: { in: ["EMPLOYEE_COMPLETED", "COMPLETED", "HR_REVIEW"] } }
    });
    const filledEmpIds = new Set(filledResponses.map(r => r.employeeId));

    // Doldurmayanları bul
    const missingEmployees = targetEmployees.filter(emp => !filledEmpIds.has(emp.id));

    let sentCount = 0;
    for (const emp of missingEmployees) {
      if (!emp.userId) continue;

      // Dashboard Notification
      await prisma.notification.create({
        data: {
          userId: emp.userId,
          title: "Eğitim İhtiyaç Analizi Hatırlatması",
          content: `Henüz ${period.name} formunu tamamlamadığınız görülmektedir. Lütfen süresi bitmeden formunuzu tamamlayınız.`,
          type: "WARNING",
          link: "/panel/training-needs"
        }
      });

      // Mail Stüdyosu
      if (emp.email) {
        void notifyTrainingNeedsReminder(period.tenantId, emp.email, {
          employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
          periodName: period.name,
          periodId: period.id,
          endDate: period.endDate?.toLocaleDateString("tr-TR"),
        });
        sentCount++;
      }
    }

    // Audit Log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: period.tenantId,
        userId: session.user.id,
        action: "SEND_REMINDERS",
        details: JSON.stringify({ periodId, sentCount })
      }
    });

    return NextResponse.json({ success: true, sentCount });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
