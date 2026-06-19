import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfYear, endOfYear, differenceInHours } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    if (!["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN","MANAGER"].includes(((session as any)?.user?.role)))
      return NextResponse.json({ error: "Bu raporu görüntüleme yetkiniz yok" }, { status: 403 });

    const tenantId = session.user.tenantId;
    const config = await prisma.overtimeConfig.findUnique({
      where: { tenantId: tenantId! }
    });

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "summary"; // summary, limits, cost, anomaly, budget

    if (type === "limits") {
      const currentYearStart = startOfYear(new Date());
      const employees = await prisma.employee.findMany({
        where: { tenantId: tenantId! },
        select: { id: true, firstName: true, lastName: true, department: true }
      });

      const reports = [];
      for (const emp of employees) {
        const total = await (prisma as any).overtimeRealization.aggregate({
          where: {
            preApproval: {
              employeeId: emp.id,
              tenantId: tenantId!,
              requestedDate: { gte: currentYearStart }
            },
            status: "APPROVED"
          },
          _sum: { actualHours: true }
        });

        const totalHours = total._sum.actualHours || 0;
        const maxHours = config?.maxYearlyOvertimeHours || 270;
        const warningThreshold = maxHours - 20;

        if (totalHours > warningThreshold) { // Limit yakını veya aşımı
          reports.push({
            id: emp.id,
            name: `${emp.firstName} ${emp.lastName}`,
            department: emp.department,
            totalHours,
            remaining: Math.max(0, maxHours - totalHours),
            status: totalHours >= maxHours ? "CRITICAL" : "WARNING"
          });
        }
      }
      return NextResponse.json({ reports });
    }

    if (type === "cost") {
      // Basit maliyet raporu: Saat * Katsayı (Varsayılan 1.5) * Tahmini saatlik ücret
      const monthlyData = await (prisma as any).overtimeRealization.findMany({
        where: {
          preApproval: { tenantId: tenantId! },
          status: "APPROVED"
        },
        include: {
          preApproval: {
            include: { employee: { select: { department: true, salary: true } } }
          }
        }
      });

      const deptCosts: any = {};
      const weekdayRate = config?.rateWeekday || 1.5;
      const weekendRate = config?.rateWeekend || 2.0;

      monthlyData.forEach((r: any) => {
        const dept = r.preApproval.employee.department || "Diğer";
        const hourlyRate = (r.preApproval.employee.salary || 30000) / 225;
        
        // Günü kontrol et (0: Pazar, 6: Cumartesi)
        const day = new Date(r.actualStart).getDay();
        const currentRate = (day === 0 || day === 6) ? weekendRate : weekdayRate;
        
        const cost = r.actualHours * hourlyRate * currentRate;
        
        if (!deptCosts[dept]) deptCosts[dept] = { department: dept, totalCost: 0, totalHours: 0 };
        deptCosts[dept].totalCost += cost;
        deptCosts[dept].totalHours += r.actualHours;
      });

      return NextResponse.json({ reports: Object.values(deptCosts) });
    }

    if (type === "anomaly") {
       // Anomali tespiti: Ortalama + 2 Standart Sapma
       // (API'de anomali olarak işaretlenen pre-approval'ları listeler)
       const anomalies = await (prisma as any).overtimeAuditLog.findMany({
         where: {
           tenantId: tenantId!,
           actionType: "PRE_REQUEST",
           newValue: { contains: "isAnomaly\":true" }
         },
         orderBy: { createdAt: "desc" },
         take: 20
       });

       const reports = anomalies.map((a: any) => {
         const data = JSON.parse(a.newValue);
         return {
           id: a.id,
           date: a.createdAt,
           details: data.anomalyMessage,
           plannedHours: data.plannedHours
         };
       });

       return NextResponse.json({ reports });
    }

    // Default: Summary for Charts
    const summary = await (prisma as any).overtimeRealization.findMany({
      where: {
        preApproval: { tenantId: tenantId! },
        status: "APPROVED",
        createdAt: { gte: startOfYear(new Date()) }
      },
      select: { actualHours: true, createdAt: true }
    });

    const monthlySummary: any = {};
    summary.forEach((s: any) => {
      const month = s.createdAt.toLocaleString('tr-TR', { month: 'long' });
      if (!monthlySummary[month]) monthlySummary[month] = { month, totalHours: 0 };
      monthlySummary[month].totalHours += s.actualHours;
    });

    return NextResponse.json({ reports: Object.values(monthlySummary) });

  } catch (error) {
    console.error("[GET /api/overtime/reports]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
