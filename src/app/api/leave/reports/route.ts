import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isManager = [ "SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN" ].includes(session.user.role);
    if (!isManager) return NextResponse.json({ error: "Raporlara erişim yetkiniz yok" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    let tenantId = session.user.tenantId;
    
    // Super Admin can override tenantId
    const queryTenantId = searchParams.get("selectedTenantId");
    if (isSuperAdmin && queryTenantId) {
      tenantId = queryTenantId;
    }

    if (!tenantId && !isSuperAdmin) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    const type = searchParams.get("type") ?? "overview"; // overview | financial | trends | legal | simulation
    const year = parseInt(searchParams.get("year") ?? String(new Date().getFullYear()));

    if (type === "overview") {
      const [totalRequests, pending, approved, rejected, activeEmployees] = await Promise.all([
        prisma.leaveRequest.count({ where: { tenantId: tenantId!, startDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } } }),
        prisma.leaveRequest.count({ where: { tenantId: tenantId!, status: "PENDING" } }),
        prisma.leaveRequest.count({ where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } } }),
        prisma.leaveRequest.count({ where: { tenantId: tenantId!, status: "REJECTED", startDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } } }),
        prisma.employee.count({ where: { tenantId: tenantId!, employmentStatus: "ACTIVE" } }),
      ]);

      // Hiç izin kullanmayan çalışanlar (bu yıl)
      const employeesWithLeave = await prisma.leaveRequest.findMany({
        where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: new Date(`${year}-01-01`) } },
        select: { employeeId: true },
        distinct: ["employeeId"],
      });
      const neverOnLeave = activeEmployees - employeesWithLeave.length;

      // Departman bazlı özet
      const departmentStats = await prisma.leaveRequest.groupBy({
        by: ["tenantId"],
        where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] } },
        _sum: { workingDays: true },
        _count: { id: true },
      });

      return NextResponse.json({
        type: "overview",
        year,
        summary: { totalRequests, pending, approved, rejected, activeEmployees, neverOnLeave },
      });
    }

    if (type === "financial") {
      // Onaylanan izinlerin finansal yükü
      const approvedRequests = await prisma.leaveRequest.findMany({
        where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } },
        include: { employee: { select: { salary: true, firstName: true, lastName: true, department: true } } },
      });

      // Ortalama maaş hesapla (maaşı olmayanlar için)
      const salaryEmployees = await prisma.employee.findMany({ where: { tenantId: tenantId!, salary: { not: null } }, select: { salary: true } });
      const avgSalary = salaryEmployees.length > 0
        ? salaryEmployees.reduce((s, e) => s + (e.salary ?? 0), 0) / salaryEmployees.length
        : 30000; // Fallback

      const financialData = approvedRequests.map((r) => {
        const salary = r.employee.salary ?? avgSalary;
        const dailyCost = salary / 22; // Aylık çalışma günü
        const cost = dailyCost * r.workingDays;
        return { employeeName: `${r.employee.firstName} ${r.employee.lastName}`, department: r.employee.department, workingDays: r.workingDays, cost: Math.round(cost), hasSalary: !!r.employee.salary };
      });

      const totalCost = financialData.reduce((s, d) => s + d.cost, 0);
      const totalDays = financialData.reduce((s, d) => s + d.workingDays, 0);

      return NextResponse.json({ type: "financial", year, financialData, totalCost, totalDays, avgSalary, currency: "TRY" });
    }

    if (type === "trends") {
      // Aylık trend analizi
      const monthlyData = [];
      for (let m = 1; m <= 12; m++) {
        const monthStart = new Date(`${year}-${String(m).padStart(2, "0")}-01`);
        const monthEnd = new Date(year, m, 0); // Son gün
        const [count, totalDays] = await Promise.all([
          prisma.leaveRequest.count({ where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: monthStart, lte: monthEnd } } }),
          prisma.leaveRequest.aggregate({ where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: monthStart, lte: monthEnd } }, _sum: { workingDays: true } }),
        ]);
        monthlyData.push({ month: m, monthName: monthStart.toLocaleString("tr-TR", { month: "long" }), requestCount: count, totalWorkingDays: totalDays._sum.workingDays ?? 0 });
      }

      // Basit tahmin (son 3 ay ortalaması)
      const last3 = monthlyData.slice(-3);
      const avgLast3 = last3.reduce((s, d) => s + d.requestCount, 0) / 3;
      const prediction = { nextMonthEstimate: Math.round(avgLast3), trend: avgLast3 > (monthlyData[monthlyData.length - 4]?.requestCount ?? 0) ? "artış" : "düşüş" };

      return NextResponse.json({ type: "trends", year, monthlyData, prediction });
    }

    if (type === "legal") {
      // Yasal risk: izin kullanmayanlar + limit aşanlar
      const currentYear = new Date().getFullYear();
      const balances = await prisma.leaveBalance.findMany({
        where: { tenantId: tenantId!, year: currentYear },
        include: { employee: { select: { id: true, firstName: true, lastName: true, department: true, hireDate: true } } },
      });

      const legalRisks = balances.map((b) => {
        const remaining = b.entitledDays + b.carriedOverDays - b.usedDays - b.pendingDays;
        const usagePercent = b.entitledDays > 0 ? (b.usedDays / b.entitledDays) * 100 : 0;
        const risks = [];
        if (b.usedDays === 0) risks.push("HİÇ İZİN KULLANILMADI");
        if (remaining > b.entitledDays * 0.5) risks.push("KULLANILMAYAN İZİN RİSKİ");
        if (b.pendingDays > b.entitledDays) risks.push("BAKİYE AŞIMI RİSKİ");
        return { employee: b.employee, entitledDays: b.entitledDays, usedDays: b.usedDays, pendingDays: b.pendingDays, remaining, usagePercent: Math.round(usagePercent), risks };
      });

      const highRisk = legalRisks.filter((r) => r.risks.length > 0);
      return NextResponse.json({ type: "legal", year: currentYear, legalRisks, highRiskCount: highRisk.length, highRisk });
    }

    if (type === "simulation") {
      const employeeCount = parseInt(searchParams.get("employeeCount") ?? "10");
      const month = parseInt(searchParams.get("month") ?? String(new Date().getMonth() + 1));

      const totalActive = await prisma.employee.count({ where: { tenantId: tenantId!, employmentStatus: "ACTIVE" } });
      const absencePercent = totalActive > 0 ? (employeeCount / totalActive) * 100 : 0;

      let operationRisk: "DÜŞÜK" | "ORTA" | "YÜKSEK" | "KRİTİK";
      if (absencePercent < 10) operationRisk = "DÜŞÜK";
      else if (absencePercent < 20) operationRisk = "ORTA";
      else if (absencePercent < 35) operationRisk = "YÜKSEK";
      else operationRisk = "KRİTİK";

      // O ay için geçmiş veri
      const historicalMonth = await prisma.leaveRequest.count({
        where: { tenantId: tenantId!, status: { in: ["APPROVED", "OVERRIDE_APPROVED"] }, startDate: { gte: new Date(`${year}-${String(month).padStart(2, "0")}-01`), lte: new Date(year, month, 0) } },
      });

      return NextResponse.json({
        type: "simulation",
        simulation: { employeeCount, month, totalActive, absencePercent: Math.round(absencePercent), operationRisk, historicalAvg: historicalMonth },
        warnings: absencePercent >= 30 ? [`${Math.round(absencePercent)}% devamsızlık oranı kritik eşiği aşıyor!`] : [],
      });
    }

    return NextResponse.json({ error: "Geçersiz rapor türü" }, { status: 400 });
  } catch (error) {
    console.error("[GET /api/leave/reports]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
