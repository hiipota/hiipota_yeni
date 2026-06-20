/** Sistem varsayılan tetik kuralları — şirket özelleştirmedikçe bunlar geçerli */

export type TriggerDefaults = {
  autoSend: boolean;
  delayMinutes: number;
  repeatHours: number | null;
};

const IMMEDIATE: TriggerDefaults = { autoSend: true, delayMinutes: 0, repeatHours: null };
const OFF: TriggerDefaults = { autoSend: false, delayMinutes: 0, repeatHours: null };
const REMINDER: TriggerDefaults = { autoSend: true, delayMinutes: 0, repeatHours: 72 };
const DELAYED_DAY: TriggerDefaults = { autoSend: true, delayMinutes: 1440, repeatHours: null };

const AUTO_TYPES = new Set([
  "REQUEST_SUBMITTED",
  "EMPLOYEE_REQUEST_CREATED",
  "APPROVED",
  "MANAGER_APPROVED",
  "FINAL_APPROVAL",
  "REQUEST_REJECTED",
  "REQUEST_CANCELLED",
  "PASSWORD_RESET",
  "TWO_FACTOR_CODE",
  "WELCOME_ACCOUNT",
  "ACCOUNT_LOCKED",
  "VISITOR_INVITATION",
  "HOST_VISITOR_ARRIVAL",
  "VISITOR_CHECKOUT",
  "NEW_ANNOUNCEMENT",
  "URGENT_ANNOUNCEMENT",
  "MEETING_INVITE",
  "MEETING_CANCELLED",
  "ONBOARDING_WELCOME",
]);

const OPTIONAL_TYPES = new Set([
  "HR_NOTIFICATION",
  "SURVEY_INVITATION",
  "CRM_FOLLOWUP",
  "CRM_QUOTE_SENT",
  "CRM_APPOINTMENT",
  "PROFILE_UPDATED",
  "CONTRACT_RENEWAL",
  "MEETING_MINUTES",
  "CMA_SURVEY_INVITE",
]);

const REMINDER_TYPES = new Set([
  "REMINDER",
  "ANNOUNCEMENT_REMINDER",
  "SURVEY_REMINDER",
  "MISSING_FORM",
  "MISSING_DOCUMENT",
  "DOCUMENT_EXPIRY",
]);

export function getCatalogTriggerDefaults(module: string, type: string): TriggerDefaults {
  if (REMINDER_TYPES.has(type)) {
    if (type === "MISSING_FORM" || type === "MISSING_DOCUMENT") return DELAYED_DAY;
    return REMINDER;
  }
  if (AUTO_TYPES.has(type)) return IMMEDIATE;
  if (OPTIONAL_TYPES.has(type)) return OFF;
  if (module === "auth") return IMMEDIATE;
  return OFF;
}

export type AutomationPolicy = "AUTO" | "MANUAL" | "CUSTOM";

export function effectiveAutoSend(
  policy: AutomationPolicy,
  ruleAutoSend: boolean
): boolean {
  if (policy === "MANUAL") return false;
  if (policy === "AUTO") return ruleAutoSend;
  return ruleAutoSend;
}

export function formatDelayLabel(minutes: number): string {
  if (minutes <= 0) return "Hemen";
  if (minutes < 60) return `${minutes} dk sonra`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} saat sonra`;
  return `${Math.round(minutes / 1440)} gün sonra`;
}
