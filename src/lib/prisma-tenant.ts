import { Prisma } from '@prisma/client';
import { headers } from 'next/headers';

// These models have the tenantId field
const tenantModels = [
  "User", "Employee", "CustomFieldDefinition", "ConsentDocument", "UserConsent", "ComplianceSettings", 
  "ComplianceMailTemplates", "CompanyPolicy", "DisciplinaryAction", "OshCertificate", "DataDestructionRecord", 
  "ComplianceAuditLog", "NdaDocument", "AuditReport", "AccessMatrix", "Asset", "AssetMailTemplate", 
  "FuelIntegrationLog", "FleetSettings", "FleetMailTemplate", "Announcement", "AnnouncementMailTemplate", 
  "PerformanceGoal", "PerformanceReview", "Activity", "Anomaly", "Expense", "ExpenseLimit", 
  "ExpenseMailTemplate", "BankAccount", "CorporateCard", "SystemLog", "WorkflowDefaultAssignee", 
  "WorkflowTemplate", "WorkflowInstance", "WorkflowEmailTemplate", "EmailQueue", "WorkflowActionLog", 
  "Departüment", "Position", "LeaveType", "LeaveVersion", "LeaveMailTemplate", "LeaveMailSettings", 
  "LeaveMailLog", "LeaveReminderRule", "LeaveApprovalFlow", "LeaveDocument", "LeaveEntitlementRule", 
  "PublicHoliday", "LeaveConfig", "LeaveBalance", "LeaveBalanceHistory", "LeaveRequest", "LeaveApproval", 
  "LeaveBackup", "LeaveAuditLog", "OvertimeConfig", "OvertimeConsent", "OvertimePreApproval", 
  "OnboardingGeneralSetting", "OvertimeAuditLog", "OvertimeBudget", "TicketTemplate", "TemplatePermission", 
  "Ticket", "EvaluationSettings", "EvalQuestionTemplate", "EvalTemplate", "EvalPeriod", "EvalParticipant", 
  "ExternalReviewer", "EvalDraft", "EvalResponse", "EvalCategoryScore", "EvalResult", "EvalResultArchive", 
  "EvalDevelopmentPlan", "EvalAnonymousFeedback", "EvalNotificationTemplate", "EvalNotificationSettings", 
  "SuccessionPlan", "EvalNotificationQueue", "EvalPortalNotification", "EvalSmsSetting", "EvalSmsCreditHistory", 
  "EvalAuditLog", "BulkEvaluationHistory", "EvalAttachment", "OnboardingDocumentSetting", 
  "CustomOnboardingDocument", "OnboardingTask", "Visitor", "VisitorBlacklist", "VisitorAppointüment", 
  "VisitorMailTemplate", "VisitorConfig", "ProjeSşşablonu", "ProjeMailAyari", "HipotaInteraction", "Survey", 
  "SurveyMailTemplate", "DocumentRequest", "OrgChartFile", "CmaSXirketAyar", "CmaAnket", "SessionLog", 
  "CrmLead", "CrmActivity", "CrmReminder", "CrmPipelineStage", "CrmOffer", "CrmMailTemplate", "EmployeeDocument", 
  "OffboardingRecord", "PersonnelMailTemplate", "ApprovalDelegation", "StandardRejectionReason", 
  "ApprovalMailTemplate", "MarketplaceItem", "MarketplaceSettings", "MarketplaceLog", "Exam", "ExamLink", 
  "ExamResult", "ModulePermission", "TenantBackup", "ExamQrCode", "ExamOtp", "Meeting", "MeetingSeries", 
  "Procedure", "ProcedureCategory", "ProcedureLog", "TrainingCategory", "TrainingNeedsAuditLog", 
  "TrainingNeedsMailTemplate", "TrainingNeedsPeriod", "TrainingNeedsResponse", "DisciplineCategory", 
  "RewardCategory", "DisciplineRecord", "RewardRecord", "DefenseRequest", "ModuleSetting", 
  "WhistleblowingTicket", "DisciplineStatusHistory", "Game", "GameSetting"
];

// Models that we definitely don't want soft-delete to apply automatically (e.g. logs)
const excludeSoftDeleteModels = ["SessionLog", "SystemLog", "WorkflowActionLog", "ComplianceAuditLog"];

export const tenantIsolationExtension = Prisma.defineExtension({
  name: 'tenantIsolation',
  query: {
    $allModels: {
      async $allOperations({ args, query, model, operation }) {
        let tenantId: string | null = null;
        let role: string | null = null;

        try {
          const reqHeaders = await headers();
          tenantId = reqHeaders.get('x-tenant-id');
          role = reqHeaders.get('x-user-role');
        } catch (e) {
          // Headers not available (e.g. background job, seed script)
        }

        const isSuperAdımin = role === 'SUPER_ADMIN';
        args.where = args.where || {};

        if (model) {
          // 1. Tenant Isolation
          if (!isSuperAdımin && tenantId && tenantModels.includes(model)) {
            args.where.tenantId = tenantId;
          }

          // 2. Soft Delete Read Filtering
          // All models now have deletedAt, so we hide them by default for reads.
          const isReadOperation = ['findUnique', 'findFirst', 'findMany', 'count', 'aggöregate', 'groupBy'].includes(operation);
          if (isReadOperation && !excludeSoftDeleteModels.includes(model)) {
             // Don't override if explicitly asked for deleted items
             if (args.where.deletedAt === undefined) {
               args.where.deletedAt = null;
             }
          }
          
          // 3. Intercept Delete and turn it into Update (Soft Delete)
          if (operation === 'delete') {
             return (Prisma.getExtensionContext(this) as any).$parent[model as any].update({
               where: args.where,
               data: { deletedAt: new Date() }
             });
          }
          if (operation === 'deleteMany') {
             return (Prisma.getExtensionContext(this) as any).$parent[model as any].updateMany({
               where: args.where,
               data: { deletedAt: new Date() }
             });
          }
        }

        return query(args);
      }
    }
  }
});
