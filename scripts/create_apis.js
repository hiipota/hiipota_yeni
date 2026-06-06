const fs = require('fs');
const path = require('path');

const makeDir = (dir) => {
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
  }
};

const baseApiDir = path.join(__dirname, '..', 'src', 'app', 'api', 'training-needs');
makeDir(path.join(baseApiDir, 'periods'));
makeDir(path.join(baseApiDir, 'trainings'));
makeDir(path.join(baseApiDir, 'responses'));
makeDir(path.join(baseApiDir, 'approvals'));
makeDir(path.join(baseApiDir, 'reports'));
makeDir(path.join(baseApiDir, 'audit-logs'));

// ----------------------------------------------------
// 1. Periods API Route
// ----------------------------------------------------
const periodsRoute = `import { getServerSession } from "next-auth";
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
            content: \`\${period.name} süreci başlamıştır. Lütfen formunuzu tamamlayın.\`,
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
            subject: \`\${companyName} Eğitim İhtiyaç Analizi Süreci Başladı\`,
            body: \`Merhaba \${emp.firstName} \${emp.lastName},\\n\\n\${period.name} kapsamındaki Eğitim İhtiyaç Analizi süreci başlamıştır.\\n\\nİşinizde ihtiyaç duyduğunuz eğitim gelişim alanlarını sisteme girmeniz beklenmektedir.\\n\\nSon Katılım Tarihi: \${period.endDate.toLocaleDateString()}\\n\\nTeşekkür ederiz.\\nİnsan Kaynakları Departmanı\`,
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
`;

// ----------------------------------------------------
// 2. Trainings API Route
// ----------------------------------------------------
const trainingsRoute = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = session.user.tenantId;

    const categories = await prisma.trainingCategory.findMany({
      where: {
        OR: [
          { tenantId: null }, // Global eğitimler
          { tenantId: tenantId } // Şirkete özel eğitimler
        ]
      },
      include: {
        trainings: true
      }
    });

    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Sadece Süper Admin veya Şirket Admin
    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { action, name, categoryId, description, level, duration } = body;

    const tenantId = session.user.role === "SUPER_ADMIN" ? null : session.user.tenantId;

    if (action === "ADD_CATEGORY") {
      const category = await prisma.trainingCategory.create({
        data: {
          name,
          tenantId
        }
      });
      return NextResponse.json(category);
    } else if (action === "ADD_TRAINING") {
      const training = await prisma.trainingItem.create({
        data: {
          categoryId,
          name,
          description: description || "",
          level: level || "Orta Seviye",
          duration: duration || "1 Gün"
        }
      });
      return NextResponse.json(training);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { type, id, name, description, level, duration } = body;

    if (type === "CATEGORY") {
      const updated = await prisma.trainingCategory.update({
        where: { id },
        data: { name }
      });
      return NextResponse.json(updated);
    } else if (type === "TRAINING") {
      const updated = await prisma.trainingItem.update({
        where: { id },
        data: {
          name,
          description,
          level,
          duration
        }
      });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

// ----------------------------------------------------
// 3. Responses API Route
// ----------------------------------------------------
const responsesRoute = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const periodId = searchParams.get("periodId");
    const employeeId = searchParams.get("employeeId"); // Belirli bir personel için sorgu (Amir/HR için)

    if (!periodId) return NextResponse.json({ error: "Period ID is required" }, { status: 400 });

    const userEmployeeId = session.user.employeeId || "";

    // Personel Modu: Kendi formunu getir
    if (!employeeId) {
      const response = await prisma.trainingNeedsResponse.findFirst({
        where: { periodId, employeeId: userEmployeeId },
        include: {
          selections: {
            include: {
              trainingItem: true,
              managerAlternativeTraining: true
            }
          }
        }
      });
      return NextResponse.json(response || null);
    }

    // Amir / HR Modu: Belirtilen personelin formunu getir
    const response = await prisma.trainingNeedsResponse.findFirst({
      where: { periodId, employeeId },
      include: {
        employee: true,
        selections: {
          include: {
            trainingItem: true,
            managerAlternativeTraining: true
          }
        }
      }
    });

    return NextResponse.json(response || null);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { periodId, selections, additionalRequest } = body;

    const userEmployeeId = session.user.employeeId;
    if (!userEmployeeId) return NextResponse.json({ error: "Employee profile not found" }, { status: 400 });

    const period = await prisma.trainingNeedsPeriod.findUnique({ where: { id: periodId } });
    if (!period) return NextResponse.json({ error: "Period not found" }, { status: 404 });
    if (period.status !== "ACTIVE") return NextResponse.json({ error: "Period is not active" }, { status: 400 });

    if (selections.length > 5) {
      return NextResponse.json({ error: "En fazla 5 eğitim seçebilirsiniz." }, { status: 400 });
    }

    // Var olan yanıtı bul veya yeni oluştur
    let response = await prisma.trainingNeedsResponse.findFirst({
      where: { periodId, employeeId: userEmployeeId }
    });

    if (response && response.status !== "DRAFT") {
      return NextResponse.json({ error: "Gönderilen form üzerinde değişiklik yapılamaz. Kayıt kilitlidir." }, { status: 400 });
    }

    if (!response) {
      response = await prisma.trainingNeedsResponse.create({
        data: {
          tenantId: session.user.tenantId,
          periodId,
          employeeId: userEmployeeId,
          status: "EMPLOYEE_COMPLETED",
          additionalRequest
        }
      });
    } else {
      response = await prisma.trainingNeedsResponse.update({
        where: { id: response.id },
        data: {
          status: "EMPLOYEE_COMPLETED",
          additionalRequest,
          updatedAt: new Date()
        }
      });
      // Eski seçimleri sil
      await prisma.trainingNeedsSelection.deleteMany({
        where: { responseId: response.id }
      });
    }

    // Seçimleri kaydet
    for (const sel of selections) {
      await prisma.trainingNeedsSelection.create({
        data: {
          responseId: response.id,
          trainingItemId: sel.trainingItemId,
          reason: sel.reason
        }
      });
    }

    // Amire mail ve notification gönder
    const employee = await prisma.employee.findUnique({
      where: { id: userEmployeeId },
      include: { firstManager: true }
    });

    if (employee && employee.firstManager) {
      const manager = employee.firstManager;
      if (manager.userId) {
        // Dashboard notification
        await prisma.notification.create({
          data: {
            userId: manager.userId,
            title: "Personel Eğitim Talebi Onay Bekliyor",
            content: \`\${employee.firstName} \${employee.lastName} eğitim ihtiyaç formunu doldurdu ve onayınızı bekliyor.\`,
            type: "INFO",
            link: "/panel/training-needs"
          }
        });
      }

      if (manager.email) {
        // Mail queue
        await prisma.emailQueue.create({
          data: {
            tenantId: session.user.tenantId,
            userId: manager.userId || "",
            to: manager.email,
            subject: "Personel Eğitim Değerlendirmesi Onayınızı Bekliyor",
            body: \`Merhaba \${manager.firstName} \${manager.lastName},\\n\\nSize bağlı personellerden \${employee.firstName} \${employee.lastName} eğitim ihtiyaç analizini tamamlamıştır.\\n\\nPersonelin gelişim ihtiyaçlarını değerlendirmeniz ve onayınız beklenmektedir.\\n\\nTeşekkür ederiz.\`,
            status: "PENDING"
          }
        });
      }
    }

    // Audit log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        action: "SUBMIT_RESPONSE",
        details: JSON.stringify({ responseId: response.id, selectionCount: selections.length })
      }
    });

    return NextResponse.json(response);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

// ----------------------------------------------------
// 4. Approvals API Route
// ----------------------------------------------------
const approvalsRoute = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const userEmployeeId = session.user.employeeId;
    if (!userEmployeeId) return NextResponse.json([]);

    const { searchParams } = new URL(request.url);
    const periodId = searchParams.get("periodId");

    if (!periodId) return NextResponse.json({ error: "Period ID required" }, { status: 400 });

    // Amir olarak kendine bağlı ve form doldurmuş çalışanları getir
    const responses = await prisma.trainingNeedsResponse.findMany({
      where: {
        periodId,
        employee: {
          firstManagerId: userEmployeeId
        },
        status: { in: ["EMPLOYEE_COMPLETED", "MANAGER_PENDING", "COMPLETED", "HR_REVIEW"] }
      },
      include: {
        employee: true,
        selections: {
          include: {
            trainingItem: true,
            managerAlternativeTraining: true
          }
        }
      }
    });

    return NextResponse.json(responses);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { responseId, approvals } = body; // approvals: array of { selectionId, isApprovedByManager, managerAlternativeTrainingId, managerReasonDropdown, managerFreeText }

    const response = await prisma.trainingNeedsResponse.findUnique({
      where: { id: responseId },
      include: { employee: true }
    });

    if (!response) return NextResponse.json({ error: "Response not found" }, { status: 404 });

    // Her bir seçim için amir kararını kaydet
    for (const app of approvals) {
      await prisma.trainingNeedsSelection.update({
        where: { id: app.selectionId },
        data: {
          isApprovedByManager: app.isApprovedByManager,
          managerAlternativeTrainingId: app.managerAlternativeTrainingId || null,
          managerReasonDropdown: app.managerReasonDropdown || null,
          managerFreeText: app.managerFreeText || null
        }
      });
    }

    // Response status'ünü güncelle
    const updatedResponse = await prisma.trainingNeedsResponse.update({
      where: { id: responseId },
      data: {
        status: "COMPLETED", // Süreç tamamlandı
        updatedAt: new Date()
      }
    });

    // Audit log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        action: "APPROVE_RESPONSE",
        details: JSON.stringify({ responseId, employeeId: response.employeeId })
      }
    });

    return NextResponse.json(updatedResponse);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

// ----------------------------------------------------
// 5. Reports API Route
// ----------------------------------------------------
const reportsRoute = `import { getServerSession } from "next-auth";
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
          reportMap[item.id].reasons.push(\`\${employee.firstName} \${employee.lastName} (\${dept}): \${sel.reason}\`);
        }
        reportMap[item.id].demandedBy.push(\`\${employee.firstName} \${employee.lastName} (\${dept}) - \${sel.isApprovedByManager === true ? 'Amir Onaylı' : sel.isApprovedByManager === false ? 'Alternatif Önerildi' : 'Onay Bekliyor'}\`);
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
          employeeName: \`\${emp.firstName} \${emp.lastName}\`,
          managerName: mgr ? \`\${mgr.firstName} \${mgr.lastName}\` : "Atanmamış",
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
          employeeName: \`\${emp.firstName} \${emp.lastName}\`,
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
`;

// ----------------------------------------------------
// 6. Audit Logs API Route
// ----------------------------------------------------
const auditLogsRoute = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json([]);

    const logs = await prisma.trainingNeedsAuditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            username: true,
            firstName: true,
            lastName: true
          }
        }
      }
    });

    return NextResponse.json(logs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

// API dosyalarını yaz
fs.writeFileSync(path.join(baseApiDir, 'periods', 'route.ts'), periodsRoute);
fs.writeFileSync(path.join(baseApiDir, 'trainings', 'route.ts'), trainingsRoute);
fs.writeFileSync(path.join(baseApiDir, 'responses', 'route.ts'), responsesRoute);
fs.writeFileSync(path.join(baseApiDir, 'approvals', 'route.ts'), approvalsRoute);
fs.writeFileSync(path.join(baseApiDir, 'reports', 'route.ts'), reportsRoute);
fs.writeFileSync(path.join(baseApiDir, 'audit-logs', 'route.ts'), auditLogsRoute);

console.log('Training Needs API routes created successfully!');
