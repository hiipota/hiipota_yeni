import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { sendLeaveMail } from "@/lib/leave-mail";
import { calculateRequiredDays } from "@/lib/leave-calculator";
import { isLeaveTypeAllowedForGender } from "@/lib/leave-defaults";
import { resolveScopedTenantId } from "@/lib/tenant-auth";
import { canCreateProxyLeave, getSubmitterDisplayName } from "@/lib/leave-proxy";

const ALLOWED_MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

/**
 * İki tarih arasındaki iş günlerini hesaplar
 * Cumartesi (isteğe bağlı), Pazar ve resmi tatiller hariç
 */
function calculateWorkingDays(
  start: Date,
  end: Date,
  workOnSaturday: boolean,
  holidayDates: Set<string>
): number {
  let count = 0;
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const endCopy = new Date(end);
  endCopy.setHours(23, 59, 59, 999);

  while (cur <= endCopy) {
    const dayOfWeek = cur.getDay(); // 0=Pazar, 6=Cumartesi
    const dateStr = cur.toISOString().split("T")[0];
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const isHoliday = holidayDates.has(dateStr);

    if (!isSunday && !(isSaturday && !workOnSaturday) && !isHoliday) {
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

/**
 * Akıllı öneri üretir (örn: "Perşembe+Cuma → hafta sonu ile X gün tatil")
 */
function generateSmartSuggestion(startDate: Date, endDate: Date): string | null {
  const startDay = startDate.getDay(); // 0=Pazar, 1=Pazartesi...
  const endDay = endDate.getDay();

  // Cuma ile bitiyor mu?
  if (endDay === 5) {
    const extendedEnd = new Date(endDate);
    extendedEnd.setDate(extendedEnd.getDate() + 2); // Pazar
    const totalDays = Math.ceil((extendedEnd.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return `💡 ${endDate.toLocaleDateString("tr-TR", { weekday: "long" })} ile bitirdiniz! Hafta sonu dahil toplam ${totalDays} günlük tatil yapabilirsiniz.`;
  }

  // Perşembe-Cuma seçimi
  if (startDay === 4 && endDay === 5) {
    return `💡 Perşembe ve Cuma seçtiniz. Hafta sonu dahil 4 gün tatil yapabilirsiniz!`;
  }

  // Pazartesi başlıyor
  if (startDay === 1) {
    const prevFriday = new Date(startDate);
    prevFriday.setDate(prevFriday.getDate() - 3);
    const extended = Math.ceil((endDate.getTime() - prevFriday.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    if (extended > 0) {
      return `💡 Pazartesi başlayarak önceki hafta sonu ile birleştirirseniz ${extended} günlük uzun tatil yapabilirsiniz!`;
    }
  }

  return null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const role = session.user.role;
    const isSuperAdmin = role === "SUPER_ADMIN";
    
    // Log for debugging
    
    const logPrefix = `[${new Date().toISOString()}] REQ_DEBUG -> User: ${session.user.email}, Role: ${role}, isSuper: ${isSuperAdmin}, tenantId: ${tenantId}\n`;
    

    if (!tenantId && !isSuperAdmin) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });
    const { searchParams } = new URL(req.url);
    const isManager = ALLOWED_MANAGE_ROLES.includes(role);

    const page = parseInt(searchParams.get("page") ?? "1");
    const limit = parseInt(searchParams.get("limit") ?? "20");
    const status = searchParams.get("status") ?? undefined;
    const employeeId = searchParams.get("employeeId") ?? undefined;
    const targetTenantId = searchParams.get("tenantId") || undefined;
    const activeToday = searchParams.get("activeToday") === "true";

    let where: any = {};
    
    // Tenant filtering
    if (isSuperAdmin) {
      if (targetTenantId) where.tenantId = targetTenantId;
      // if no targetTenantId, show all for Super Admin
    } else {
      where.tenantId = tenantId;
    }

    // Find current employee record if not super admin
    const currentEmployee = !isSuperAdmin ? await prisma.employee.findFirst({
      where: { email: session.user.email ?? "", tenantId: tenantId! },
    }) : null;

    if (!isSuperAdmin && !isManager) {
      if (!currentEmployee) return NextResponse.json({ data: [], total: 0 });
      
      where.OR = [
        { employeeId: currentEmployee.id },
        { approvals: { some: { approverId: currentEmployee.id } } }
      ];
    } else if (employeeId) {
      where.employeeId = employeeId;
    }

    if (status === "APPROVED_WAITING_FOR_FORM") {
      where.OR = [
        { status: { in: ["APPROVED", "COMPLETED"] }, isSignedFormReceived: false },
        { status: "CANCELLED", isCancelFormReceived: false }
      ];
    } else if (status) {
      where.status = status;
    }
    
    if (activeToday) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      where.status = "APPROVED";
      where.startDate = { lte: today };
      where.endDate = { gte: today };
    }

    

    const [requests, total] = await Promise.all([
      prisma.leaveRequest.findMany({
        where,
        select: {
          id: true,
          startDate: true,
          endDate: true,
          workingDays: true,
          status: true,
          createdAt: true,
          tenant: { select: { name: true } },
          leaveType: { select: { name: true, color: true, code: true } },
          employee: {
            select: {
              id: true,
              systemCode: true,
              firstName: true,
              lastName: true,
              department: true,
              photoUrl: true,
              leaveBalances: {
                select: {
                  leaveTypeCode: true,
                  entitledDays: true,
                  usedDays: true,
                  pendingDays: true,
                  carriedOverDays: true,
                  year: true
                }
              }
            }
          },
          conflictInfo: true,
          approvals: {
            where: { status: "PENDING" },
            orderBy: { approverOrder: "asc" },
            take: 1,
            select: {
              approver: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.leaveRequest.count({ where }),
    ]);

        // Tekilleştirme: Aynı ID'ye sahip izin taleplerinin (mükerrer kayıtların) React key çakışması ve veri tekrarlaması yapmasını önler.
    const seen = new Set();
    const uniqueRequests = requests.filter(r => {
      if (seen.has(r.id)) return false;
      seen.add(r.id);
      return true;
    });

    

    const formattedRequests = uniqueRequests.map(r => {
      const year = new Date(r.startDate).getFullYear();
      const balanceObj = r.employee.leaveBalances?.find(
        (b: any) => b.leaveTypeCode === r.leaveType?.code && b.year === year
      );
      const remainingBalance = balanceObj 
        ? (balanceObj.entitledDays + balanceObj.carriedOverDays - balanceObj.usedDays - balanceObj.pendingDays) 
        : null;

      const { leaveBalances, ...employeeWithoutBalances } = r.employee;
      return {
        ...r,
        employee: employeeWithoutBalances,
        remainingBalance
      };
    });

    return NextResponse.json({
      data: formattedRequests,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    
    
    console.error("[GET /api/leave/requests]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const body = await req.json();
    const { leaveTypeId, startDate, endDate, reason, suggestedBackupId, targetEmployeeId, tenantId: bodyTenantId } = body;

    const tenantScope = resolveScopedTenantId(session, bodyTenantId);
    if (!tenantScope.ok) {
      return NextResponse.json({ error: tenantScope.error }, { status: tenantScope.status });
    }
    const tenantId = tenantScope.tenantId;

    if (!leaveTypeId || !startDate || !endDate) {
      return NextResponse.json({ error: "İzin türü, başlangıç ve bitiş tarihi zorunludur" }, { status: 422 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) return NextResponse.json({ error: "Başlangıç tarihi bitiş tarihinden önce olmalıdır" }, { status: 422 });

    const sessionEmployee = await prisma.employee.findFirst({
      where: { email: session.user.email ?? "", tenantId },
    });

    let employee = sessionEmployee;
    let isProxyRequest = false;

    if (targetEmployeeId && targetEmployeeId !== sessionEmployee?.id) {
      const canProxy = await canCreateProxyLeave(session, tenantId);
      if (!canProxy) {
        return NextResponse.json({ error: "Başkası adına izin talebi oluşturma yetkiniz yok." }, { status: 403 });
      }
      const target = await prisma.employee.findFirst({
        where: { id: targetEmployeeId, tenantId, employmentStatus: "ACTIVE" },
      });
      if (!target) {
        return NextResponse.json({ error: "Seçilen personel bulunamadı." }, { status: 404 });
      }
      employee = target;
      isProxyRequest = true;
    } else if (targetEmployeeId && sessionEmployee && targetEmployeeId === sessionEmployee.id) {
      employee = sessionEmployee;
    }

    if (!employee) {
      return NextResponse.json({ error: "Personel kaydı bulunamadı." }, { status: 404 });
    }

    const leaveType = await prisma.leaveType.findFirst({
      where: { id: leaveTypeId, tenantId, isActive: true },
    });
    if (!leaveType) return NextResponse.json({ error: "Geçersiz veya aktif olmayan izin türü" }, { status: 422 });

    if (!isLeaveTypeAllowedForGender(leaveType.gender, employee.gender)) {
      return NextResponse.json({ error: "Bu izin türü personelin cinsiyeti için uygun değil." }, { status: 422 });
    }

    if (leaveType.reasonFieldRequired && !reason?.trim()) {
      const label = leaveType.reasonFieldLabel || "Açıklama";
      return NextResponse.json({ error: `${label} alanı zorunludur.` }, { status: 422 });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const noticeDays = Math.floor((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (leaveType.enforceMinNotice && noticeDays < leaveType.minNoticeDays) {
      return NextResponse.json({
        error: `Bu izin türü için en az ${leaveType.minNoticeDays} gün önceden bildirim yapılmalıdır.`,
      }, { status: 422 });
    }

    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { name: true } });
    const companyName = tenant?.name ?? "Şirket";

    const year = start.getFullYear();
    const holidays = await prisma.publicHoliday.findMany({
      where: { tenantId, OR: [{ isRecurring: true }, { year }] },
    });
    const holidaySet = new Set<string>(holidays.map((h) => {
      const d = new Date(h.date);
      if (h.isRecurring) d.setFullYear(year);
      return d.toISOString().split("T")[0];
    }));

    let config = await prisma.leaveConfig.findUnique({ where: { tenantId } });
    if (!config) config = await prisma.leaveConfig.create({ data: { tenantId } });

    const workingDays = await calculateRequiredDays(start, end, tenantId, leaveType.id, employee.id);
    if (workingDays <= 0) {
      return NextResponse.json({ error: "Seçilen tarihler arasında iş günü bulunmamaktadır." }, { status: 422 });
    }

    const balance = await prisma.leaveBalance.findUnique({
      where: { tenantId_employeeId_leaveTypeCode_year: { tenantId, employeeId: employee.id, leaveTypeCode: leaveType.code, year } },
    });
    const available = balance ? balance.entitledDays + balance.carriedOverDays - balance.usedDays - balance.pendingDays : 0;
    if (leaveType.code === "ANNUAL_PAID" && available < workingDays) {
      return NextResponse.json({
        error: `Yeterli izin bakiyesi bulunmamaktadır. Mevcut: ${available} gün, Talep: ${workingDays} gün.`,
      }, { status: 422 });
    }

    const existingConflict = await prisma.leaveRequest.findFirst({
      where: {
        tenantId,
        employeeId: employee.id,
        status: { in: ["PENDING", "APPROVED"] },
        OR: [{ startDate: { lte: end }, endDate: { gte: start } }],
      },
    });
    if (existingConflict) {
      return NextResponse.json({ error: "Bu tarihler arasında zaten onaylanmış veya bekleyen bir izin talebi bulunmaktadır." }, { status: 409 });
    }

    const teamSize = employee.department
      ? await prisma.employee.count({ where: { tenantId, department: employee.department ?? undefined, employmentStatus: "ACTIVE" } })
      : 0;

    const teamConflicts = employee.department ? await prisma.leaveRequest.findMany({
      where: {
        tenantId,
        status: { in: ["PENDING", "APPROVED"] },
        OR: [{ startDate: { lte: end }, endDate: { gte: start } }],
        employee: { department: employee.department },
      },
      include: { employee: { select: { firstName: true, lastName: true } } },
    }) : [];

    const conflictPercent = teamSize > 0 ? (teamConflicts.length / teamSize) * 100 : 0;

    if (config.maxTeamAbsencePercent > 0 && conflictPercent >= config.maxTeamAbsencePercent) {
      return NextResponse.json({
        error: `Departmanınızdan çok fazla kişi aynı tarihte izinli. Mevcut durum: %${Math.round(conflictPercent)} (Limit: %${config.maxTeamAbsencePercent})`,
        conflictInfo: { count: teamConflicts.length, teamSize, percent: Math.round(conflictPercent) },
      }, { status: 422 });
    }

    const conflictInfo = teamConflicts.length > 0
      ? { count: teamConflicts.length, teamSize, percent: Math.round(conflictPercent), employees: teamConflicts.map((c) => `${c.employee.firstName} ${c.employee.lastName}`) }
      : null;

    const smartSuggestion = generateSmartSuggestion(start, end);
    const submitterName = getSubmitterDisplayName(session);
    const employeeFullName = `${employee.firstName} ${employee.lastName}`;
    const proxyNote = isProxyRequest
      ? `\n\n⚠ Bu talep, ${submitterName} tarafından ${employeeFullName} adına oluşturulmuştur.`
      : "";

    const approvers = [];
    let currentOrder = 1;

    if (body.selectedApproverId) {
      const selectedManager = await prisma.employee.findFirst({ where: { id: body.selectedApproverId, tenantId } });
      if (selectedManager) approvers.push({ id: selectedManager.id, order: currentOrder++ });
    } else if (employee.leaveApprover1Id) {
      const approver1 = await prisma.employee.findFirst({ where: { id: employee.leaveApprover1Id, tenantId } });
      if (approver1) approvers.push({ id: approver1.id, order: currentOrder++ });
    }

    const hrAdmin = await prisma.user.findFirst({ where: { tenantId, role: "HR_ADMIN" } });
    if (hrAdmin) {
      const hrEmployee = await prisma.employee.findFirst({ where: { email: hrAdmin.email ?? "", tenantId } });
      if (hrEmployee && !approvers.find(a => a.id === hrEmployee.id)) {
        approvers.push({ id: hrEmployee.id, order: currentOrder++ });
      }
    }

    const companyAdmin = await prisma.user.findFirst({ where: { tenantId, role: "COMPANY_ADMIN" } });
    if (companyAdmin) {
      const companyAdminEmployee = await prisma.employee.findFirst({ where: { email: companyAdmin.email ?? "", tenantId } });
      if (companyAdminEmployee && !approvers.find(a => a.id === companyAdminEmployee.id)) {
        approvers.push({ id: companyAdminEmployee.id, order: currentOrder++ });
      }
    }

    const request = await prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: employee.id,
        leaveTypeId,
        leaveTypeCode: leaveType.code,
        startDate: start,
        endDate: end,
        workingDays,
        reason,
        status: "PENDING",
        smartSuggestion,
        conflictInfo: conflictInfo ? JSON.stringify(conflictInfo) : null,
        backupEmployeeId: suggestedBackupId ?? null,
        isProxyRequest,
        submittedByUserId: isProxyRequest ? session.user.id : null,
      },
    });

    const mailBase = {
      employee_name: employeeFullName,
      leave_type: leaveType.name,
      start_date: start.toLocaleDateString("tr-TR"),
      end_date: end.toLocaleDateString("tr-TR"),
      total_days: workingDays.toString(),
      company_name: companyName,
      submitter_name: submitterName,
    };

    for (const approver of approvers) {
      const token = crypto.randomBytes(32).toString("hex");
      const tokenExpiresAt = new Date(Date.now() + (config.approvalExpiryHours * 60 * 60 * 1000));

      await prisma.leaveApproval.create({
        data: {
          tenantId,
          leaveRequestId: request.id,
          approverId: approver.id,
          approverOrder: approver.order,
          status: "PENDING",
          actionToken: token,
          tokenExpiresAt,
        },
      });

      if (approver.order === 1) {
        const approverEmployee = await prisma.employee.findFirst({ where: { id: approver.id } });
        if (approverEmployee?.email) {
          await sendLeaveMail(tenantId, "REQUEST_SUBMITTED", approverEmployee.email, {
            ...mailBase,
            manager_name: `${approverEmployee.firstName} ${approverEmployee.lastName}`,
            approval_link: `${process.env.NEXTAUTH_URL}/api/leave/approvals/token?token=${token}&action=APPROVED`,
            additional_notes: proxyNote.trim(),
          });
        }
      }
    }

    if (isProxyRequest && employee.email) {
      await sendLeaveMail(tenantId, "EMPLOYEE_REQUEST_CREATED", employee.email, {
        ...mailBase,
        additional_notes: `${submitterName} tarafından adınıza izin talebi oluşturuldu. Onay süreci başlatılmıştır.`,
      });
    }

    if (suggestedBackupId && config.notifyBackupBeforeApproval) {
      const backupEmployee = await prisma.employee.findFirst({ where: { id: suggestedBackupId, tenantId } });
      if (backupEmployee?.email) {
        await prisma.leaveBackup.create({
          data: {
            tenantId,
            leaveRequestId: request.id,
            requesterId: employee.id,
            backupId: suggestedBackupId,
            suggestedBy: isProxyRequest ? "ADMIN" : "EMPLOYEE",
            confirmedByHR: false,
          },
        });

        await sendLeaveMail(tenantId, "HR_NOTIFICATION", backupEmployee.email, {
          employee_name: employeeFullName,
          start_date: start.toLocaleDateString("tr-TR"),
          end_date: end.toLocaleDateString("tr-TR"),
          company_name: companyName,
        });
      }
    }

    if (balance && leaveType.code === "ANNUAL_PAID") {
      await prisma.leaveBalance.update({
        where: { id: balance.id },
        data: { pendingDays: { increment: workingDays } },
      });
    }

    await prisma.leaveAuditLog.create({
      data: {
        tenantId,
        leaveRequestId: request.id,
        action: isProxyRequest ? "CREATED_PROXY" : "CREATED",
        actorId: session.user.id,
        actorRole: session.user.role,
        details: JSON.stringify({
          workingDays,
          leaveTypeCode: leaveType.code,
          approversCount: approvers.length,
          targetEmployeeId: employee.id,
          isProxyRequest,
        }),
      },
    });

    for (const approver of approvers) {
      const approverEmployee = await prisma.employee.findUnique({ where: { id: approver.id } });
      const linkedUser = await prisma.user.findFirst({ where: { email: approverEmployee?.email ?? "", tenantId } });

      if (linkedUser) {
        const proxyHint = isProxyRequest ? ` (${submitterName} tarafından girildi)` : "";
        await prisma.notification.create({
          data: {
            userId: linkedUser.id,
            title: "Yeni İzin Onay Talebi",
            content: `${employeeFullName} adına izin talebi${proxyHint}: ${workingDays} gün.`,
            type: "ACTION",
            link: "/panel/leave/approvals",
          },
        });
      }
    }

    if (suggestedBackupId) {
      const backupEmployee = await prisma.employee.findUnique({ where: { id: suggestedBackupId } });
      const linkedBackupUser = await prisma.user.findFirst({ where: { email: backupEmployee?.email ?? "", tenantId } });

      if (linkedBackupUser) {
        await prisma.notification.create({
          data: {
            userId: linkedBackupUser.id,
            title: "Yedek Personel Önerisi",
            content: `${employeeFullName} sizi izin döneminde yedek personel olarak önerdi.`,
            type: "INFO",
            link: "/panel/leave",
          },
        });
      }
    }

    return NextResponse.json({
      request,
      workingDays,
      smartSuggestion,
      conflictInfo,
      isProxyRequest,
      message: approvers.length === 0
        ? "İzin talebi otomatik onaylandı (onaylayıcı atanmamış)."
        : isProxyRequest
          ? `${employeeFullName} adına izin talebi oluşturuldu. ${approvers.length} onaylayıcıya bildirim gönderildi.`
          : `İzin talebiniz oluşturuldu. ${approvers.length} onaylayıcıya bildirim gönderildi.`,
    }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/leave/requests]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
