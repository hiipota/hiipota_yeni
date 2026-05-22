import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { startOfMonth, endOfMonth } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const month = parseInt(searchParams.get("month") || (new Date().getMonth() + 1).toString());
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());

    // 1. Şirket ERP Ayarlarını Al
    const config = await (prisma as any).overtimeConfig.findUnique({ where: { tenantId: tenantId! } });
    const erpType = config?.erpType || "GENERIC";

    // 2. Onaylı Mesaileri Getir
    const startDate = startOfMonth(new Date(year, month - 1));
    const endDate = endOfMonth(new Date(year, month - 1));

    const realizations = await (prisma as any).overtimeRealization.findMany({
      where: {
        preApproval: {
          tenantId: tenantId!,
          requestedDate: { gte: startDate, lte: endDate }
        },
        status: "APPROVED"
      },
      include: {
        preApproval: {
          include: { employee: true }
        }
      }
    });

    // 3. ERP Tipine Göre Formatla
    let exportData: any = null;
    let contentType = "application/json";
    let fileName = `puantaj_${year}_${month}`;

    if (erpType === "LOGO") {
      // Örn: Logo XML formatı (Basitleştirilmiş)
      exportData = `<?xml version="1.0" encoding="UTF-8"?>
<PAYROLL_DATA>
  ${realizations.map((r: any) => `
  <ENTRY>
    <EMPLOYEE_CODE>${r.preApproval.employee.id}</EMPLOYEE_CODE>
    <HOURS>${r.actualHours}</HOURS>
    <DATE>${r.actualStart.toISOString().split('T')[0]}</DATE>
    <TYPE>OVERTIME</TYPE>
  </ENTRY>`).join('')}
</PAYROLL_DATA>`;
      contentType = "application/xml";
      fileName += ".xml";
    } else {
      // Generic JSON with detailed breakdown
      exportData = realizations.map((r: any) => {
        const day = new Date(r.actualStart).getDay();
        const isWeekend = (day === 0 || day === 6);
        return {
          employeeId: r.preApproval.employee.id,
          name: `${r.preApproval.employee.firstName} ${r.preApproval.employee.lastName}`,
          hours: r.actualHours,
          type: isWeekend ? "WEEKEND_OVERTIME" : "WEEKDAY_OVERTIME",
          date: r.actualStart,
          department: r.preApproval.employee.department
        };
      });
      fileName += ".json";
    }

    return new NextResponse(typeof exportData === 'string' ? exportData : JSON.stringify(exportData), {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${fileName}"`
      }
    });

  } catch (error) {
    console.error("[GET /api/overtime/payroll/export]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
