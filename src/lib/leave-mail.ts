import { triggerModuleMail } from "@/lib/mail-studio/trigger-service";
import { sendModuleMail } from "@/lib/mail-studio/service";
import { LEAVE_MAIL_TYPES } from "@/lib/mail-catalog/leave";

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
  bypassAutomation?: boolean;
  leaveRequestId?: string;
};

/** Otomasyon kurallarına göre izin maili tetikler */
export async function sendLeaveMail(
  tenantId: string,
  type: LeaveMailType,
  recipient: string,
  variables: MailVariables,
  options?: SendLeaveMailOptions
) {
  if (options?.forceRealSend || options?.bypassAutomation) {
    return sendModuleMail("leave", tenantId, type, recipient, variables as Record<string, string | undefined>, {
      forceRealSend: options?.forceRealSend,
      referenceId: options?.leaveRequestId,
    });
  }

  return triggerModuleMail("leave", tenantId, type, recipient, variables as Record<string, string | undefined>, {
    referenceId: options?.leaveRequestId,
  });
}
