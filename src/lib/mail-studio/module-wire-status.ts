/**
 * Mail Stüdyosu — modül olay bağlantı durumu
 * SMTP kurulmasa bile triggerModuleMail log/kuyruk/test modu ile çalışır.
 */

export type ModuleMailWireStatus = "wired" | "partial" | "catalog_only";

export const MODULE_MAIL_WIRE_STATUS: Record<
  string,
  { status: ModuleMailWireStatus; events: string[]; note?: string }
> = {
  leave: { status: "wired", events: ["create", "approve", "reject", "cancel", "reminder"] },
  expense: { status: "wired", events: ["create", "approve", "reject"] },
  overtime: {
    status: "wired",
    events: ["pre_approval_create", "pre_approval_decision", "realization_decision"],
  },
  tickets: { status: "wired", events: ["create", "approval_decision"] },
  training_needs: {
    status: "wired",
    events: ["submit", "manager_approve", "period_reminder"],
  },
  movements: {
    status: "wired",
    events: ["trigger", "approval", "reject", "cancel", "next_step", "sla_cron"],
    note: "SLA cron: movements-sla → Mail Stüdyosu REMINDER",
  },
  workflows: {
    status: "wired",
    events: ["trigger", "approval", "reject", "cancel", "interval_reminder_cron"],
    note: "reminder-worker → Mail Stüdyosu REMINDER",
  },
  marketplace: { status: "wired", events: ["offer", "accept", "reject", "counter"] },
  announcements: { status: "wired", events: ["publish_broadcast"] },
  meetings: { status: "wired", events: ["invite", "cancel"] },
  visitors: { status: "wired", events: ["appointment_create"] },
  crm: { status: "wired", events: ["followup_reminder"], note: "Cron: process-emails → mailReminders.crm" },
  surveys: { status: "wired", events: ["publish", "reminder_cron"] },
  cma: { status: "wired", events: ["status_yayinda"] },
  compliance: { status: "wired", events: ["unsigned_reminder_cron"] },
  projects: { status: "wired", events: ["task_assign"] },
  fleet: { status: "wired", events: ["expiry_reminder_cron"] },
  bank: { status: "wired", events: ["card_create"] },
  assets: { status: "wired", events: ["assign", "pert"] },
  procedures: { status: "wired", events: ["publish"] },
  exams: { status: "wired", events: ["link_invite", "kvkk_consent", "session_start", "result_hr"] },
  auth: { status: "wired", events: ["password_reset", "two_factor", "welcome_account"] },
  onboarding: { status: "wired", events: ["missing_document_remind"] },
  employees: { status: "wired", events: ["capacity_warning"] },
  performance: { status: "catalog_only", events: [] },
  performance360: { status: "catalog_only", events: [] },
  discipline: { status: "catalog_only", events: [] },
  approvals: { status: "catalog_only", events: [], note: "Toplu onay hub — alt modüller tetikler" },
};

/** Gecikmeli Mail Stüdyosu kuyruğu: GET /api/cron/process-emails (CRON_SECRET) */
export const MAIL_STUDIO_CRON_PATH = "/api/cron/process-emails";
