import { LEAVE_MAIL_TYPES } from "@/lib/mail-catalog/leave";
import { sendModuleMail } from "@/lib/mail-studio/service";

export type LeaveMailType = (typeof LEAVE_MAIL_TYPES)[number];

export interface MailVariables {
  employee_name?: string;
  manager_name?: string;
  leave_type?: string;
  start_date?: string;
  end_date?: string;
  total_days?: string;
  company_name?: string;
  approval_link?: string;
  additional_notes?: string;
  submitter_name?: string;
  cancellation_reason?: string;
  rejection_reason?: string;
}

export type SendLeaveMailOptions = {
  forceRealSend?: boolean;
  leaveRequestId?: string;
};

export async function sendLeaveMail(
  tenantId: string,
  type: LeaveMailType,
  recipient: string,
  variables: MailVariables,
  options?: SendLeaveMailOptions
) {
  return sendModuleMail("leave", tenantId, type, recipient, variables as Record<string, string | undefined>, {
    forceRealSend: options?.forceRealSend,
    referenceId: options?.leaveRequestId,
  });
}
