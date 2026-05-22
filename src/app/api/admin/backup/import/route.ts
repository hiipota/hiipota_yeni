import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Bu işlem için sadece Süper Admin yetkilidir" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    if (!file) return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 400 });

    const bytes = await file.arrayBuffer();
    const wb = XLSX.read(bytes, { type: "buffer" });

    const getSheetData = (name: string) => {
      const sheet = wb.Sheets[name];
      if (!sheet) return null;
      return XLSX.utils.sheet_to_json(sheet);
    };

    const getSheet = (name: string) => getSheetData(name);

    const tenants = getSheet("Tenants");
    const departments = getSheet("Departments");
    const positions = getSheet("Positions");
    const users = getSheet("Users");
    const employees = getSheet("Employees");
    const customFieldDefs = getSheet("CustomFieldDefs");
    const customFieldValues = getSheet("CustomFieldValues");
    const bankAccounts = getSheet("BankAccounts");
    const corporateCards = getSheet("CorporateCards");
    const expenses = getSheet("Expenses");
    const assets = getSheet("Assets");
    const assetAssignments = getSheet("AssetAssignments");
    const leaveTypes = getSheet("LeaveTypes");
    const leaveEntitlementRules = getSheet("LeaveEntitlementRules");
    const publicHolidays = getSheet("PublicHolidays");
    const leaveConfigs = getSheet("LeaveConfigs");
    const leaveBalances = getSheet("LeaveBalances");
    const leaveRequests = getSheet("LeaveRequests");
    const leaveApprovals = getSheet("LeaveApprovals");
    const leaveBackups = getSheet("LeaveBackups");
    const leaveAuditLogs = getSheet("LeaveAuditLogs");
    const overtimeConfigs = getSheet("OvertimeConfigs");
    const overtimeConsents = getSheet("OvertimeConsents");
    const overtimePreApprovals = getSheet("OvertimePreApprovals");
    const overtimeRealizations = getSheet("OvertimeRealizations");
    const overtimeAuditLogs = getSheet("OvertimeAuditLogs");
    const overtimeBudgets = getSheet("OvertimeBudgets");
    const performanceGoals = getSheet("PerformanceGoals");
    const performanceReviews = getSheet("PerformanceReviews");
    const workflowTemplates = getSheet("WorkflowTemplates");
    const workflowStepTemplates = getSheet("WorkflowStepTemplates");
    const workflowDefaultAssignees = getSheet("WorkflowDefAssignees");
    const workflowEmailTemplates = getSheet("WorkflowEmailTemplates");
    const workflowInstances = getSheet("WorkflowInstances");
    const workflowStepInstances = getSheet("WorkflowStepInstances");
    const stepAssignees = getSheet("StepAssignees");
    const workflowActionLogs = getSheet("WorkflowActionLogs");
    const announcements = getSheet("Announcements");
    const announcementLogs = getSheet("AnnouncementLogs");
    const emailQueues = getSheet("EmailQueues");
    const activities = getSheet("Activities");
    const systemLogs = getSheet("SystemLogs");
    const consentDocuments = getSheet("ConsentDocuments");
    const userConsents = getSheet("UserConsents");

    const clean = (item: any) => {
      const newItem = { ...item };
      Object.keys(newItem).forEach(key => {
        // Parse dates
        if (typeof newItem[key] === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(newItem[key])) {
          newItem[key] = new Date(newItem[key]);
        }
        // Do NOT parse JSON strings here, as the Prisma schema expects String for these fields in SQLite
      });
      return newItem;
    };

    // Restore process (Transactional)
    await prisma.$transaction(async (tx) => {
      // ORDER IS CRITICAL for Foreign Key constraints
      const models: any = {
        tenant: tenants,
        department: departments,
        position: positions,
        user: users,
        employee: employees,
        leaveType: leaveTypes,
        leaveConfig: leaveConfigs,
        publicHoliday: publicHolidays,
        overtimeConfig: overtimeConfigs,
        workflowTemplate: workflowTemplates,
        workflowEmailTemplate: workflowEmailTemplates,
        leaveEntitlementRule: leaveEntitlementRules,
        workflowStepTemplate: workflowStepTemplates,
        workflowDefaultAssignee: workflowDefaultAssignees,
        asset: assets,
        bankAccount: bankAccounts,
        corporateCard: corporateCards,
        customFieldDefinition: customFieldDefs,
        leaveBalance: leaveBalances,
        leaveRequest: leaveRequests,
        overtimeConsent: overtimeConsents,
        overtimePreApproval: overtimePreApprovals,
        performanceGoal: performanceGoals,
        announcement: announcements,
        leaveApproval: leaveApprovals,
        leaveBackup: leaveBackups,
        overtimeRealization: overtimeRealizations,
        performanceReview: performanceReviews,
        assetAssignment: assetAssignments,
        announcementLog: announcementLogs,
        customFieldValue: customFieldValues,
        expense: expenses,
        activity: activities,
        systemLog: systemLogs,
        emailQueue: emailQueues,
        workflowInstance: workflowInstances,
        workflowStepInstance: workflowStepInstances,
        stepAssignee: stepAssignees,
        workflowActionLog: workflowActionLogs,
        overtimeBudget: overtimeBudgets,
        leaveAuditLog: leaveAuditLogs,
        overtimeAuditLog: overtimeAuditLogs,
        consentDocument: consentDocuments,
        userConsent: userConsents
      };

      for (const [modelName, data] of Object.entries(models)) {
        if (data && Array.isArray(data)) {
          for (const item of data) {
            try {
              const cleaned = clean(item);
              const { id, createdAt, updatedAt, ...rest } = cleaned;
              
              if (!id) continue;

              // Filter out null or empty strings that might be relation fields in Excel
              const updateData: any = {};
              Object.keys(rest).forEach(key => {
                if (rest[key] !== null && rest[key] !== undefined && rest[key] !== "") {
                  updateData[key] = rest[key];
                }
              });
              
              await (tx as any)[modelName].upsert({
                where: { id },
                update: updateData,
                create: { id, ...updateData, createdAt: createdAt || new Date() },
              });
            } catch (err: any) {
              throw new Error(`[${modelName} - ${item.id || 'unknown'}] ${err.message}`);
            }
          }
        }
      }
    }, {
      timeout: 60000 // 60 seconds
    });

    return NextResponse.json({ success: true, message: "Sistem verileri başarıyla geri yüklendi" });
  } catch (error: any) {
    console.error("Import error:", error);
    
    // Log to SystemLog for Debug Dashboard
    try {
      await prisma.systemLog.create({
        data: {
          type: "ERROR",
          level: "DETAILED",
          data: JSON.stringify({
            module: "BACKUP_IMPORT",
            message: "Geri yükleme başarısız oldu",
            details: error.message
          }),
          sessionId: "BACKUP_" + Date.now(),
          userId: session.user.id,
          tenantId: session.user.tenantId || "SYSTEM"
        }
      });
    } catch (e) {
      console.error("Failed to log import error to DB:", e);
    }

    return NextResponse.json({ 
      error: "Geri yükleme sırasında bir hata oluştu", 
      details: error.message 
    }, { status: 500 });
  }
}
