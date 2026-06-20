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
    events: ["submit", "manager_approve"],
    note: "Legacy emailQueue ile paralel",
  },
  movements: {
    status: "wired",
    events: ["trigger", "approval", "reject", "cancel", "next_step"],
    note: "Legacy emailQueue ile paralel",
  },
  workflows: {
    status: "wired",
    events: ["trigger", "approval", "reject", "cancel"],
    note: "movements ile aynı motor",
  },
  marketplace: { status: "wired", events: ["offer", "accept", "reject", "counter"] },
  announcements: { status: "wired", events: ["publish_broadcast"] },
  meetings: { status: "wired", events: ["invite", "cancel"] },
  visitors: { status: "wired", events: ["appointment_create"] },
  crm: { status: "partial", events: [], note: "CRM_FOLLOWUP şablonu hazır; hatırlatma cron bekliyor" },
  assets: { status: "partial", events: [], note: "Zimmet atama legacy sendMail" },
  procedures: { status: "partial", events: ["publish"], note: "Yayın legacy sendMail" },
  exams: { status: "partial", events: ["invite"], note: "Legacy sendMail" },
  auth: { status: "partial", events: ["password_reset"], note: "Legacy sendMail" },
  surveys: { status: "catalog_only", events: [] },
  compliance: { status: "catalog_only", events: [] },
  employees: { status: "catalog_only", events: [] },
  fleet: { status: "catalog_only", events: [] },
  bank: { status: "catalog_only", events: [] },
  projects: { status: "catalog_only", events: [] },
  performance: { status: "catalog_only", events: [] },
  performance360: { status: "catalog_only", events: [] },
  discipline: { status: "catalog_only", events: [] },
  approvals: { status: "catalog_only", events: [], note: "Toplu onay hub — alt modüller tetikler" },
  onboarding: { status: "partial", events: ["remind"], note: "emailQueue hatırlatma" },
  cma: { status: "catalog_only", events: [] },
};

/** Gecikmeli Mail Stüdyosu kuyruğu: GET /api/cron/process-emails (CRON_SECRET) */
export const MAIL_STUDIO_CRON_PATH = "/api/cron/process-emails";
