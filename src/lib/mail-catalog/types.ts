export type MailCatalogEntry = {
  module: string;
  type: string;
  label: string;
  stage: string;
  recipient: string;
  description: string;
  variables: string[];
  subject: string;
  body: string;
  bodyHtml: string;
};

export const SYSTEM_MAIL_TENANT_ID = "SYSTEM";

export const COMMON_VARS = [
  "employee_name",
  "manager_name",
  "requester_name",
  "approver_name",
  "company_name",
  "hr_email",
  "hr_phone",
  "department_name",
  "reference_no",
  "details",
  "amount",
  "date",
  "start_date",
  "end_date",
  "action_link",
  "approval_link",
  "rejection_reason",
  "cancellation_reason",
  "additional_notes",
  "kvkk_url",
  "portal_url",
] as const;
