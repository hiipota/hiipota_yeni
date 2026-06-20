import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  mailOnRequestCreated,
  mailApproved,
  mailRejected,
  getCompanyName,
  resolveFirstManager,
} from "@/lib/mail-studio/approval-mail";
import { startOfYear, endOfYear, subMonths } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const employeeId = searchParams.get("employeeId");
    const status = searchParams.get("status");

    const where: any = { tenantId: tenantId! };
    if (employeeId) where.employeeId = employeeId;
    if (status) where.status = status;

    const requests = await (prisma as any).overtimePreApproval.findMany({
      where,
      include: {
        employee: { select: { firstName: true, lastName: true, department: true } },
        realization: true,
      },
      orderBy: { requestedDate: "desc" },
    });

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("[GET /api/overtime/pre-approval]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { employeeId, requestedDate, plannedStart, plannedEnd, plannedHours, reason } = body;

    // 1. Şirket Ayarlarını Al
    const config = await (prisma as any).overtimeConfig.findUnique({ where: { tenantId: tenantId! } });
    if (!config) return NextResponse.json({ error: "Mesai ayarları bulunamadı" }, { status: 400 });

    // 2. Yasal Limit Kontrolü (Yıllık 270 Saat)
    const currentYearStart = startOfYear(new Date());
    const currentYearEnd = endOfYear(new Date());

    const yearlyTotal = await (prisma as any).overtimePreApproval.aggregate({
      where: {
        employeeId,
        tenantId: tenantId!,
        status: { in: ["APPROVED", "PENDING"] },
        requestedDate: { gte: currentYearStart, lte: currentYearEnd },
      },
      _sum: { plannedHours: true },
    });

    const totalHours = (yearlyTotal._sum.plannedHours || 0) + plannedHours;
    if (totalHours > config.maxYearlyOvertimeHours) {
      return NextResponse.json({ 
        error: `Yasal sınır aşımı! Yıllık toplam mesai süreniz ${config.maxYearlyOvertimeHours} saati geçemez. Mevcut: ${yearlyTotal._sum.plannedHours || 0}s, Talep: ${plannedHours}s`,
        code: "LIMIT_EXCEEDED"
      }, { status: 400 });
    }

    // 3. Yasal Muvafakatname Kontrolü (İş Kanunu m. 41)
    const currentYear = new Date(requestedDate).getFullYear();
    const consent = await (prisma as any).overtimeConsent.findUnique({
      where: {
        employeeId_year: {
          employeeId,
          year: currentYear
        }
      }
    });

    if (!consent || consent.status !== "ACTIVE") {
      return NextResponse.json({
        error: `Muvafakatname Eksik! Çalışanın ${currentYear} yılı için geçerli bir fazla mesai muvafakatnamesi bulunmamaktadır.`,
        code: "CONSENT_MISSING"
      }, { status: 400 });
    }

    // 4. Günlük Toplam Çalışma Sınırı (11 Saat) - İş Kanunu m. 63
    // Normal mesai (7.5 - 8.5 saat) + Fazla mesai toplamı 11 saati geçemez
    const estimatedTotalDailyWork = 8.5 + plannedHours; 
    if (estimatedTotalDailyWork > config.maxDailyWorkHours) {
      return NextResponse.json({
        error: `Günlük çalışma sınırı aşımı! Günlük toplam çalışma süresi (Mesai + Fazla Mesai) ${config.maxDailyWorkHours} saati geçemez.`,
        code: "DAILY_LIMIT_EXCEEDED"
      }, { status: 400 });
    }

    // 5. Kesintisiz Dinlenme Süresi Kontrolü (11 Saat) - İş Kanunu m. 68
    // Mesainin bitişi ile ertesi günkü iş başı arasında en az 11 saat olmalıdır
    const overtimeEnd = new Date(plannedEnd);
    const nextDayStart = new Date(overtimeEnd);
    nextDayStart.setDate(nextDayStart.getDate() + 1);
    nextDayStart.setHours(9, 0, 0, 0); // Varsayılan iş başı 09:00

    const restHours = (nextDayStart.getTime() - overtimeEnd.getTime()) / (1000 * 60 * 60);
    if (restHours < 11) {
      return NextResponse.json({
        error: `Yasal dinlenme süresi ihlali! Mesai bitişi ile yarınki iş başı arasında en az 11 saat kesintisiz dinlenme olmalıdır. Kalan: ${restHours.toFixed(1)}s`,
        code: "REST_PERIOD_VIOLATION"
      }, { status: 400 });
    }

    // 3. Anomali Tespiti (AI Pseudo-Code Implementation)
    const threeMonthsAgo = subMonths(new Date(), 3);
    const pastRealizations = await (prisma as any).overtimeRealization.findMany({
      where: {
        preApproval: {
          employeeId,
          tenantId: tenantId!,
          requestedDate: { gte: threeMonthsAgo }
        },
        status: "APPROVED"
      }
    });

    let isAnomaly = false;
    let anomalyMessage = "";

    if (pastRealizations.length >= 3) {
      const hours = pastRealizations.map((r: any) => r.actualHours);
      const mean = hours.reduce((a: number, b: number) => a + b, 0) / hours.length;
      const stdDev = Math.sqrt(hours.map((x: number) => Math.pow(x - mean, 2)).reduce((a: number, b: number) => a + b, 0) / hours.length);
      
      const threshold = mean + 2 * stdDev;
      if (plannedHours > threshold && plannedHours > 10) { // Sadece çok yüksek saatler için anomali de
        isAnomaly = true;
        anomalyMessage = `Anormal mesai talebi! Geçmiş ortalamanızın (${mean.toFixed(1)}s) çok üzerinde bir talep.`;
      }
    }

    // 4. Bütçe Kontrolü
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
    const dept = await (prisma as any).department.findFirst({ where: { tenantId: tenantId!, name: employee?.department || "" } });
    
    if (dept) {
      const budget = await (prisma as any).overtimeBudget.findUnique({
        where: {
          tenantId_departmentId_year_month: {
            tenantId: tenantId!,
            departmentId: dept.id,
            year: new Date().getFullYear(),
            month: new Date().getMonth() + 1
          }
        }
      });

      if (budget && (budget.usedHours + plannedHours > budget.budgetHours)) {
        return NextResponse.json({ 
          error: `Departman bütçesi yetersiz! Kalan bütçe: ${(budget.budgetHours - budget.usedHours).toFixed(1)}s`,
          code: "BUDGET_EXCEEDED"
        }, { status: 400 });
      }
    }

    // 5. Talebi Oluştur
    const request = await (prisma as any).overtimePreApproval.create({
      data: {
        tenantId: tenantId!,
        employeeId,
        requestedDate: new Date(requestedDate),
        plannedStart: new Date(plannedStart),
        plannedEnd: new Date(plannedEnd),
        plannedHours,
        reason,
        status: config.approvalMechanismActive ? "PENDING" : "APPROVED",
        approvedAt: config.approvalMechanismActive ? null : new Date(),
      }
    });

    // Audit Log
    await (prisma as any).overtimeAuditLog.create({
      data: {
        tenantId: tenantId!,
        employeeId: session.user.id!,
        actionType: "PRE_REQUEST",
        newValue: JSON.stringify({ id: request.id, plannedHours, isAnomaly, anomalyMessage }),
      }
    });

    if (config.approvalMechanismActive && request.status === "PENDING") {
      const emp = await prisma.employee.findUnique({
        where: { id: employeeId },
        select: { id: true, firstName: true, lastName: true, email: true, department: true },
      });
      if (emp) {
        const companyName = await getCompanyName(tenantId!);
        const manager = await resolveFirstManager(employeeId, tenantId!);
        void mailOnRequestCreated(
          {
            module: "overtime",
            tenantId: tenantId!,
            entityId: request.id,
            employeeId: emp.id,
            employee: emp,
            manager: manager || undefined,
            companyName,
            details: `${plannedHours} saat — ${new Date(requestedDate).toLocaleDateString("tr-TR")}`,
            portalPath: "/panel/overtime",
            extra: {
              hours: String(plannedHours),
              overtime_date: new Date(requestedDate).toLocaleDateString("tr-TR"),
              overtime_type: "Ön onay",
            },
            referenceId: request.id,
          },
          { approverEmail: manager?.email }
        );
      }
    }

    return NextResponse.json({ 
      request, 
      isAnomaly, 
      anomalyMessage,
      message: config.approvalMechanismActive ? "Mesai talebi oluşturuldu ve onaya gönderildi." : "Mesai talebi onaylandı." 
    });

  } catch (error) {
    console.error("[POST /api/overtime/pre-approval]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
