import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const searchParams = req.nextUrl.searchParams;
  const tenantId = isSuperAdmin ? searchParams.get("tenantId") : session.user.tenantId;

  // Filter conditions
  const tenantFilter = tenantId ? { tenantId } : {};
  const idFilter = tenantId ? { id: tenantId } : {};

  try {
    const safeFetch = async (model: string, filter: any) => {
      try {
        if ((prisma as any)[model]) {
          return await (prisma as any)[model].findMany({ where: filter });
        }
        return [];
      } catch (e) {
        console.error(`Backup fetch error for model ${model}:`, e);
        return [];
      }
    };

    // 1. Core Structure
    const tenants = await safeFetch("tenant", isSuperAdmin && !tenantId ? {} : idFilter);
    const departments = await safeFetch("department", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const positions = await safeFetch("position", isSuperAdmin && !tenantId ? {} : tenantFilter);
    
    // 2. Identity & Personnel
    const users = await safeFetch("user", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const employees = await safeFetch("employee", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const customFieldDefs = await safeFetch("customFieldDefinition", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const customFieldValues = await safeFetch("customFieldValue", isSuperAdmin && !tenantId ? {} : tenantFilter);
    
    // 3. Finance & Assets
    const bankAccounts = await safeFetch("bankAccount", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const corporateCards = await safeFetch("corporateCard", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const expenses = await safeFetch("expense", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const assets = await safeFetch("asset", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const assetAssignments = await safeFetch("assetAssignment", isSuperAdmin && !tenantId ? {} : tenantFilter);
    
    // 4. Leave Management (Full)
    const leaveTypes = await safeFetch("leaveType", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveEntitlementRules = await safeFetch("leaveEntitlementRule", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const publicHolidays = await safeFetch("publicHoliday", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveConfigs = await safeFetch("leaveConfig", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveBalances = await safeFetch("leaveBalance", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveRequests = await safeFetch("leaveRequest", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveApprovals = await safeFetch("leaveApproval", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveBackups = await safeFetch("leaveBackup", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const leaveAuditLogs = await safeFetch("leaveAuditLog", isSuperAdmin && !tenantId ? {} : tenantFilter);
    
    // 5. Overtime Management (Full)
    const overtimeConfigs = await safeFetch("overtimeConfig", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const overtimeConsents = await safeFetch("overtimeConsent", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const overtimePreApprovals = await safeFetch("overtimePreApproval", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const overtimeRealizations = await safeFetch("overtimeRealization", isSuperAdmin && !tenantId ? {} : { preApproval: { tenantId: tenantId } });
    const overtimeAuditLogs = await safeFetch("overtimeAuditLog", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const overtimeBudgets = await safeFetch("overtimeBudget", isSuperAdmin && !tenantId ? {} : tenantFilter);
    
    // 6. Performance & Workflows
    const performanceGoals = await safeFetch("performanceGoal", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const performanceReviews = await safeFetch("performanceReview", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowTemplates = await safeFetch("workflowTemplate", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowStepTemplates = await safeFetch("workflowStepTemplate", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowDefaultAssignees = await safeFetch("workflowDefaultAssignee", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowEmailTemplates = await safeFetch("workflowEmailTemplate", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowInstances = await safeFetch("workflowInstance", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowStepInstances = await safeFetch("workflowStepInstance", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const stepAssignees = await safeFetch("stepAssignee", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const workflowActionLogs = await safeFetch("workflowActionLog", isSuperAdmin && !tenantId ? {} : {});
    
    // 7. System & Communications
    const announcements = await safeFetch("announcement", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const announcementLogs = await safeFetch("announcementLog", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const emailQueues = await safeFetch("emailQueue", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const activities = await safeFetch("activity", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const systemLogs = await safeFetch("systemLog", isSuperAdmin && !tenantId ? {} : tenantFilter);
    const consentDocuments = await safeFetch("consentDocument", {}); // Global
    const userConsents = await safeFetch("userConsent", isSuperAdmin && !tenantId ? {} : { employee: { tenantId } });

    const wb = XLSX.utils.book_new();

    const addSheet = (data: any[], name: string) => {
      try {
        if (data && Array.isArray(data) && data.length > 0) {
          const cleanData = data.map(item => {
            const newItem = { ...item };
            Object.keys(newItem).forEach(key => {
              if (newItem[key] instanceof Date) {
                newItem[key] = newItem[key].toISOString();
              } else if (typeof newItem[key] === 'object' && newItem[key] !== null) {
                try {
                  newItem[key] = JSON.stringify(newItem[key]);
                } catch (e) {
                  newItem[key] = "[Object]";
                }
              }
            });
            return newItem;
          });
          const ws = XLSX.utils.json_to_sheet(cleanData);
          XLSX.utils.book_append_sheet(wb, ws, name.substring(0, 31)); // Excel limit
        }
      } catch (e) {
        console.error(`Sheet error (${name}):`, e);
      }
    };

    // Add all sheets in logical order
    addSheet(tenants, "Tenants");
    addSheet(departments, "Departments");
    addSheet(positions, "Positions");
    addSheet(users, "Users");
    addSheet(employees, "Employees");
    addSheet(customFieldDefs, "CustomFieldDefs");
    addSheet(customFieldValues, "CustomFieldValues");
    addSheet(bankAccounts, "BankAccounts");
    addSheet(corporateCards, "CorporateCards");
    addSheet(expenses, "Expenses");
    addSheet(assets, "Assets");
    addSheet(assetAssignments, "AssetAssignments");
    addSheet(leaveTypes, "LeaveTypes");
    addSheet(leaveEntitlementRules, "LeaveEntitlementRules");
    addSheet(publicHolidays, "PublicHolidays");
    addSheet(leaveConfigs, "LeaveConfigs");
    addSheet(leaveBalances, "LeaveBalances");
    addSheet(leaveRequests, "LeaveRequests");
    addSheet(leaveApprovals, "LeaveApprovals");
    addSheet(leaveBackups, "LeaveBackups");
    addSheet(leaveAuditLogs, "LeaveAuditLogs");
    addSheet(overtimeConfigs, "OvertimeConfigs");
    addSheet(overtimeConsents, "OvertimeConsents");
    addSheet(overtimePreApprovals, "OvertimePreApprovals");
    addSheet(overtimeRealizations, "OvertimeRealizations");
    addSheet(overtimeAuditLogs, "OvertimeAuditLogs");
    addSheet(overtimeBudgets, "OvertimeBudgets");
    addSheet(performanceGoals, "PerformanceGoals");
    addSheet(performanceReviews, "PerformanceReviews");
    addSheet(workflowTemplates, "WorkflowTemplates");
    addSheet(workflowStepTemplates, "WorkflowStepTemplates");
    addSheet(workflowDefaultAssignees, "WorkflowDefAssignees");
    addSheet(workflowEmailTemplates, "WorkflowEmailTemplates");
    addSheet(workflowInstances, "WorkflowInstances");
    addSheet(workflowStepInstances, "WorkflowStepInstances");
    addSheet(stepAssignees, "StepAssignees");
    addSheet(workflowActionLogs, "WorkflowActionLogs");
    addSheet(announcements, "Announcements");
    addSheet(announcementLogs, "AnnouncementLogs");
    addSheet(emailQueues, "EmailQueues");
    addSheet(activities, "Activities");
    addSheet(systemLogs, "SystemLogs");
    addSheet(consentDocuments, "ConsentDocuments");
    addSheet(userConsents, "UserConsents");

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    // AUDIT LOG
    await logSystem({
      tenantId: tenantId || "system",
      userId: session.user.id,
      type: "AUDIT",
      level: "BASIC",
      data: { action: "EXPORT_BACKUP", scope: tenantId ? "single_tenant" : "all_tenants", tenantId }
    });

    return new NextResponse(buf, {
      headers: {
        "Content-Disposition": `attachment; filename="Hiipota_backup_${new Date().toISOString().split('T')[0]}.xlsx"`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  } catch (error: any) {
    console.error("Critical Export error:", error);
    return NextResponse.json({ 
      error: "Yedekleme dosyası oluşturulamadı", 
      details: error.message 
    }, { status: 500 });
  }
}
