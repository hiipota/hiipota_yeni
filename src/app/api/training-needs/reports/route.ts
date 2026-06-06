import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // "most-demanded", "divergence", "participation"
    const periodId = searchParams.get("periodId");
    const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

    if (!periodId) return NextResponse.json({ error: "Period ID is required" }, { status: 400 });
    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    const period = await prisma.trainingNeedsPeriod.findUnique({ where: { id: periodId } });
    if (!period) return NextResponse.json({ error: "Period not found" }, { status: 404 });

    // 1. En Çok Talep Edilen Eğitimler Raporu
    if (type === "most-demanded") {
      const selections = await prisma.trainingNeedsSelection.findMany({
        where: {
          response: {
            periodId,
            tenantId
          }
        },
        include: {
          trainingItem: true,
          response: {
            include: {
              employee: true
            }
          }
        }
      });

      // Map ve reduce işlemleri ile verileri grupla
      const reportMap: Record<string, any> = {};

      selections.forEach(sel => {
        const item = sel.trainingItem;
        const employee = sel.response.employee;
        const dept = employee.department || "Diğer";

        if (!reportMap[item.id]) {
          reportMap[item.id] = {
            id: item.id,
            trainingName: item.name,
            category: item.description, // description kategorinin detayı veya kısa özetidir
            demandCount: 0,
            approvedCount: 0,
            departments: {} as Record<string, number>,
            reasons: [] as string[],
            demandedBy: [] as string[]
          };
        }

        reportMap[item.id].demandCount += 1;
        if (sel.isApprovedByManager !== false) { // null veya true onaylanmış/bekliyor sayılır
          reportMap[item.id].approvedCount += 1;
        }

        reportMap[item.id].departments[dept] = (reportMap[item.id].departments[dept] || 0) + 1;
        
        if (sel.reason) {
          reportMap[item.id].reasons.push(`${employee.firstName} ${employee.lastName} (${dept}): ${sel.reason}`);
        }
        reportMap[item.id].demandedBy.push(`${employee.firstName} ${employee.lastName} (${dept}) - ${sel.isApprovedByManager === true ? 'Amir Onaylı' : sel.isApprovedByManager === false ? 'Alternatif Önerildi' : 'Onay Bekliyor'}`);
      });

      const result = Object.values(reportMap).sort((a: any, b: any) => b.demandCount - a.demandCount);
      return NextResponse.json(result);
    }

    // 2. Personel / Amir Ayrışma Raporu
    if (type === "divergence") {
      const selections = await prisma.trainingNeedsSelection.findMany({
        where: {
          response: {
            periodId,
            tenantId
          },
          isApprovedByManager: false // Sadece amirin farklı eğitim önerdiği durumlar
        },
        include: {
          trainingItem: true,
          managerAlternativeTraining: true,
          response: {
            include: {
              employee: {
                include: {
                  firstManager: true
                }
              }
            }
          }
        }
      });

      const result = selections.map(sel => {
        const emp = sel.response.employee;
        const mgr = emp.firstManager;
        return {
          id: sel.id,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          managerName: mgr ? `${mgr.firstName} ${mgr.lastName}` : "Atanmamış",
          employeePreference: sel.trainingItem.name,
          managerPreference: sel.managerAlternativeTraining ? sel.managerAlternativeTraining.name : "Yok",
          divergenceReason: sel.managerReasonDropdown || "Belirtilmemiş",
          freeTextReason: sel.managerFreeText || "",
          department: emp.department || "Diğer"
        };
      });

      return NextResponse.json(result);
    }

    // 3. Katılım Raporu
    if (type === "participation") {
      // Şirketteki tüm personelleri çek
      let targetEmployees = [];
      if (period.scope === "ALL") {
        targetEmployees = await prisma.employee.findMany({
          where: { tenantId, employmentStatus: "ACTIVE" }
        });
      } else {
        const scopeVals = JSON.parse(period.scopeValue);
        if (period.scope === "DEPARTMENT") {
          targetEmployees = await prisma.employee.findMany({
            where: { tenantId, employmentStatus: "ACTIVE", department: { in: scopeVals } }
          });
        } else if (period.scope === "TITLE") {
          targetEmployees = await prisma.employee.findMany({
            where: { tenantId, employmentStatus: "ACTIVE", title: { in: scopeVals } }
          });
        } else {
          targetEmployees = await prisma.employee.findMany({
            where: { tenantId, employmentStatus: "ACTIVE" }
          });
        }
      }

      const responses = await prisma.trainingNeedsResponse.findMany({
        where: { periodId, tenantId }
      });

      const responseMap = new Map(responses.map(r => [r.employeeId, r]));

      let filledCount = 0;
      const participantsList = targetEmployees.map(emp => {
        const resp = responseMap.get(emp.id);
        const hasFilled = !!resp;
        if (hasFilled && resp.status !== "DRAFT") filledCount++;

        return {
          id: emp.id,
          employeeName: `${emp.firstName} ${emp.lastName}`,
          department: emp.department || "Diğer",
          status: hasFilled ? (resp.status === "COMPLETED" ? "Tamamlandı" : resp.status === "EMPLOYEE_COMPLETED" ? "Amir Bekliyor" : "Taslak") : "Doldurmadı",
          fillDate: hasFilled ? resp.createdAt.toLocaleDateString() : "-"
        };
      });

      const totalEmployees = targetEmployees.length || 1;
      const participationRate = Math.round((filledCount / totalEmployees) * 100);

      // Departman bazlı katılım
      const deptStats: Record<string, { total: number; filled: number }> = {};
      targetEmployees.forEach(emp => {
        const dept = emp.department || "Diğer";
        if (!deptStats[dept]) deptStats[dept] = { total: 0, filled: 0 };
        deptStats[dept].total++;

        const resp = responseMap.get(emp.id);
        if (resp && resp.status !== "DRAFT") {
          deptStats[dept].filled++;
        }
      });

      const departmentParticipation = Object.entries(deptStats).map(([dept, stats]) => ({
        department: dept,
        rate: Math.round((stats.filled / stats.total) * 100),
        total: stats.total,
        filled: stats.filled
      }));

      return NextResponse.json({
        participationRate,
        totalEmployees,
        filledCount,
        participantsList,
        departmentParticipation,
        averageCompletionDays: "1.5 Gün" // Simüle edilmiş değer
      });
    }

    return NextResponse.json({ error: "Invalid report type" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
