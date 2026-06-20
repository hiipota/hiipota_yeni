import { prisma } from "@/lib/prisma";

export type LeaveMailType = 
  | "REQUEST_SUBMITTED" 
  | "HR_NOTIFICATION" 
  | "MANAGER_APPROVED" 
  | "FINAL_APPROVAL" 
  | "REMINDER" 
  | "MISSING_FORM"
  | "EMPLOYEE_REQUEST_CREATED";

interface MailVariables {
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
}

export async function sendLeaveMail(tenantId: string, type: LeaveMailType, recipient: string, variables: MailVariables) {
  // 1. Get settings
  const settings = await prisma.leaveMailSettings.findUnique({
    where: { tenantId }
  });

  if (settings && !settings.enableMails) return;

  // 2. Get template
  let template = await prisma.leaveMailTemplate.findUnique({
    where: { tenantId_type: { tenantId, type } }
  });

  // Fallback to Global Template if not found for tenant
  if (!template) {
    template = await prisma.leaveMailTemplate.findFirst({
      where: { type, isGlobal: true }
    });
  }

  if (!template || !template.isActive) return;

  // 3. Replace variables
  let subject = template.subject;
  let body = template.body;

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`{{${key}}}`, 'g');
    subject = subject.replace(regex, value || "");
    body = body.replace(regex, value || "");
  });

  // 4. Add footer
  if (settings?.corporateFooter) {
    body += `\n\n---\n${settings.corporateFooter}`;
  }

  // 5. Test Mode or Real Send
  if (settings?.testModeActive) {
    // Save to log with special status for UI to pick up
    await prisma.leaveMailLog.create({
      data: {
        tenantId,
        recipient,
        subject,
        body,
        type,
        status: "PENDING_PREVIEW"
      }
    });
    return { status: "PREVIEW_READY", message: "Mail önizleme modunda oluşturuldu." };
  } else {
    // REAL SMTP SEND LOGIC HERE
    // For now, just log as SENT
    await prisma.leaveMailLog.create({
      data: {
        tenantId,
        recipient,
        subject,
        body,
        type,
        status: "SENT"
      }
    });
    return { status: "SENT", message: "Mail başarıyla gönderildi." };
  }
}
