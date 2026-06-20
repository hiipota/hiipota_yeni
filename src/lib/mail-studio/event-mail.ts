import { prisma } from "@/lib/prisma";
import { fireModuleMail } from "@/lib/mail-studio/module-mail";
import { buildApprovalMailVars, getCompanyName } from "@/lib/mail-studio/approval-mail";

const portalBase = () => process.env.NEXTAUTH_URL || "";

export async function notifyAnnouncementPublished(
  tenantId: string,
  recipientEmail: string,
  opts: {
    title: string;
    summary: string;
    priority?: string;
    authorName?: string;
    announcementId: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const isUrgent = opts.priority === "URGENT" || opts.priority === "CRITICAL";
  const type = isUrgent ? "URGENT_ANNOUNCEMENT" : "NEW_ANNOUNCEMENT";
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: { firstName: "", lastName: "", email: recipientEmail },
      referenceNo: opts.announcementId.slice(-8).toUpperCase(),
      details: opts.summary,
      portalPath: `/panel/announcements/${opts.announcementId}`,
    }),
    announcement_title: opts.title,
    announcement_summary: opts.summary,
    publish_date: new Date().toLocaleDateString("tr-TR"),
    author_name: opts.authorName || "",
    action_link: `${portalBase()}/panel/announcements/${opts.announcementId}`,
  };
  fireModuleMail("announcements", tenantId, type, recipientEmail, vars, {
    referenceId: opts.announcementId,
  });
}

export async function notifyMeetingInvite(
  tenantId: string,
  recipientEmail: string,
  opts: {
    meetingId: string;
    title: string;
    startTime: Date;
    endTime: Date;
    location?: string;
    organizerName?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: { firstName: "", lastName: "", email: recipientEmail },
      referenceNo: opts.meetingId.slice(-8).toUpperCase(),
      details: opts.title,
      portalPath: `/panel/meetings/${opts.meetingId}`,
    }),
    meeting_title: opts.title,
    meeting_start: opts.startTime.toLocaleString("tr-TR"),
    meeting_end: opts.endTime.toLocaleString("tr-TR"),
    meeting_location: opts.location || "",
    organizer_name: opts.organizerName || "",
    action_link: `${portalBase()}/panel/meetings/${opts.meetingId}`,
  };
  fireModuleMail("meetings", tenantId, "MEETING_INVITE", recipientEmail, vars, {
    referenceId: opts.meetingId,
  });
}

export async function notifyMeetingCancelled(
  tenantId: string,
  recipientEmail: string,
  opts: { meetingId: string; title: string; reason?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: { firstName: "", lastName: "", email: recipientEmail },
      referenceNo: opts.meetingId.slice(-8).toUpperCase(),
      details: opts.title,
      portalPath: `/panel/meetings`,
      cancellationReason: opts.reason,
    }),
    meeting_title: opts.title,
    action_link: `${portalBase()}/panel/meetings`,
  };
  fireModuleMail("meetings", tenantId, "MEETING_CANCELLED", recipientEmail, vars, {
    referenceId: opts.meetingId,
  });
}

export async function notifyVisitorInvitation(
  tenantId: string,
  visitorEmail: string,
  opts: {
    appointmentId: string;
    visitorName: string;
    hostName: string;
    visitDate: Date;
    location?: string;
    qrUrl?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.visitorName.split(" ")[0] || "",
        lastName: opts.visitorName.split(" ").slice(1).join(" ") || "",
        email: visitorEmail,
      },
      referenceNo: opts.appointmentId.slice(-8).toUpperCase(),
      details: opts.hostName,
      portalPath: "/panel/visitors",
    }),
    visitor_name: opts.visitorName,
    host_name: opts.hostName,
    visit_date: opts.visitDate.toLocaleString("tr-TR"),
    visit_location: opts.location || companyName,
    qr_code_url: opts.qrUrl || `${portalBase()}/panel/visitors`,
  };
  fireModuleMail("visitors", tenantId, "VISITOR_INVITATION", visitorEmail, vars, {
    referenceId: opts.appointmentId,
  });
}

export async function notifyMarketplaceOffer(
  tenantId: string,
  recipientEmail: string,
  opts: {
    type: "REQUEST_SUBMITTED" | "APPROVED" | "REQUEST_REJECTED";
    itemTitle: string;
    amount: number;
    conversationId: string;
    referenceId: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: "", lastName: "", email: recipientEmail },
    referenceNo: opts.referenceId.slice(-8).toUpperCase(),
    details: `${opts.itemTitle} — ${opts.amount.toLocaleString("tr-TR")} TRY`,
    portalPath: `/panel/marketplace/messages?convId=${opts.conversationId}`,
    extra: {
      order_no: opts.referenceId.slice(-8).toUpperCase(),
      amount: String(opts.amount),
      currency: "TRY",
    },
  });
  fireModuleMail("marketplace", tenantId, opts.type, recipientEmail, vars, {
    referenceId: opts.referenceId,
  });
}

export async function notifyCrmFollowup(
  tenantId: string,
  recipientEmail: string,
  opts: { leadName: string; leadId: string; note?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: opts.leadName, lastName: "", email: recipientEmail },
    referenceNo: opts.leadId.slice(-8).toUpperCase(),
    details: opts.note || "CRM takip hatırlatması",
    portalPath: `/panel/crm/leads/${opts.leadId}`,
  });
  fireModuleMail("crm", tenantId, "CRM_FOLLOWUP", recipientEmail, vars, {
    referenceId: opts.leadId,
  });
}

export async function broadcastAnnouncementMails(
  tenantId: string,
  announcement: {
    id: string;
    title: string;
    content: string;
    priority?: string;
    targetType?: string;
  },
  authorName?: string
) {
  const summary = (announcement.content || "").replace(/<[^>]+>/g, "").slice(0, 200);
  const users = await prisma.user.findMany({
    where: { tenantId, email: { not: null }, role: { not: "SUPER_ADMIN" } },
    select: { email: true },
    take: 500,
  });

  for (const u of users) {
    if (u.email) {
      void notifyAnnouncementPublished(tenantId, u.email, {
        title: announcement.title,
        summary,
        priority: announcement.priority,
        authorName,
        announcementId: announcement.id,
      });
    }
  }
}

async function tenantEmployeeEmails(tenantId: string) {
  const employees = await prisma.employee.findMany({
    where: { tenantId, email: { not: null } },
    select: { email: true, firstName: true, lastName: true },
    take: 500,
  });
  return employees.filter((e) => e.email);
}

export async function notifySurveyInvitation(
  tenantId: string,
  recipientEmail: string,
  opts: {
    surveyId: string;
    surveyTitle: string;
    deadlineDate?: string;
    estimatedMinutes?: string;
    employeeName?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.employeeName?.split(" ")[0] || "",
        lastName: opts.employeeName?.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: opts.surveyId.slice(-8).toUpperCase(),
      details: opts.surveyTitle,
      portalPath: `/panel/surveys/${opts.surveyId}`,
    }),
    survey_title: opts.surveyTitle,
    deadline_date: opts.deadlineDate || "",
    estimated_minutes: opts.estimatedMinutes || "5",
    action_link: `${portalBase()}/panel/surveys/${opts.surveyId}`,
  };
  fireModuleMail("surveys", tenantId, "SURVEY_INVITATION", recipientEmail, vars, {
    referenceId: opts.surveyId,
  });
}

export async function broadcastSurveyInvitations(
  tenantId: string,
  survey: { id: string; title: string; endDate?: Date | null; questions?: { id: string }[] }
) {
  const deadline = survey.endDate?.toLocaleDateString("tr-TR") || "";
  const estimatedMinutes = String(Math.max(3, (survey.questions?.length || 5) * 1));
  const recipients = await tenantEmployeeEmails(tenantId);
  for (const emp of recipients) {
    if (!emp.email) continue;
    void notifySurveyInvitation(tenantId, emp.email, {
      surveyId: survey.id,
      surveyTitle: survey.title,
      deadlineDate: deadline,
      estimatedMinutes,
      employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
    });
  }
}

export async function notifySurveyReminder(
  tenantId: string,
  recipientEmail: string,
  opts: { surveyId: string; surveyTitle: string; deadlineDate: string; employeeName?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.employeeName?.split(" ")[0] || "",
        lastName: opts.employeeName?.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: opts.surveyId.slice(-8).toUpperCase(),
      details: opts.surveyTitle,
      portalPath: `/panel/surveys/${opts.surveyId}`,
    }),
    survey_title: opts.surveyTitle,
    deadline_date: opts.deadlineDate,
    action_link: `${portalBase()}/panel/surveys/${opts.surveyId}`,
  };
  fireModuleMail("surveys", tenantId, "SURVEY_REMINDER", recipientEmail, vars, {
    referenceId: opts.surveyId,
  });
}

export async function notifyCmaSurveyInvite(
  tenantId: string,
  recipientEmail: string,
  opts: { anketId: number; anketAdi: string; bitisTarihi?: string; employeeName?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const ref = String(opts.anketId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.employeeName?.split(" ")[0] || "",
        lastName: opts.employeeName?.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: ref.slice(-8).toUpperCase(),
      details: opts.anketAdi,
      portalPath: "/panel/cma",
    }),
    survey_title: opts.anketAdi,
    deadline_date: opts.bitisTarihi || "",
    action_link: `${portalBase()}/panel/cma`,
  };
  fireModuleMail("cma", tenantId, "CMA_SURVEY_INVITE", recipientEmail, vars, {
    referenceId: ref,
  });
}

export async function broadcastCmaSurveyInvites(
  tenantId: string,
  anket: { id: number; adi: string; bitisTarihi?: string }
) {
  const recipients = await tenantEmployeeEmails(tenantId);
  for (const emp of recipients) {
    if (!emp.email) continue;
    void notifyCmaSurveyInvite(tenantId, emp.email, {
      anketId: anket.id,
      anketAdi: anket.adi,
      bitisTarihi: anket.bitisTarihi,
      employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
    });
  }
}

export async function notifyProjectTaskAssigned(
  tenantId: string,
  recipientEmail: string,
  opts: {
    taskId: string;
    taskName: string;
    projectName: string;
    dueDate?: string;
    assigneeName?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.assigneeName?.split(" ")[0] || "",
      lastName: opts.assigneeName?.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: opts.taskId.slice(-8).toUpperCase(),
    details: opts.taskName,
    portalPath: "/panel/projects",
    extra: {
      project_name: opts.projectName,
      task_name: opts.taskName,
      due_date: opts.dueDate || "",
    },
  });
  fireModuleMail("projects", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars, {
    referenceId: opts.taskId,
  });
}

export async function notifyFleetExpiryReminder(
  tenantId: string,
  recipientEmail: string,
  opts: { plate: string; issue: string; dueDate: string; riskLevel?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: "", lastName: "", email: recipientEmail },
    referenceNo: opts.plate.replace(/\s/g, "").slice(-8).toUpperCase(),
    details: opts.issue,
    portalPath: "/panel/fleet",
    extra: {
      vehicle_plate: opts.plate,
      trip_purpose: opts.issue,
      trip_dates: opts.dueDate,
    },
  });
  fireModuleMail("fleet", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars, {
    referenceId: opts.plate,
  });
}

export async function notifyComplianceUnsigned(
  tenantId: string,
  recipientEmail: string,
  opts: { employeeName: string; documentTitles: string; documentCount: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.employeeName.split(" ")[0] || "",
      lastName: opts.employeeName.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: "CMP-" + Date.now().toString(36).slice(-6).toUpperCase(),
    details: opts.documentTitles,
    portalPath: "/panel/compliance",
    extra: {
      compliance_item: opts.documentTitles,
      due_date: new Date().toLocaleDateString("tr-TR"),
      regulation_ref: "KVKK / İSG",
    },
  });
  fireModuleMail("compliance", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars);
}

export async function notifyOnboardingMissingDocs(
  tenantId: string,
  recipientEmail: string,
  opts: {
    employeeName: string;
    documentList: string;
    deadlineDate?: string;
    referenceId?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.employeeName.split(" ")[0] || "",
        lastName: opts.employeeName.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: (opts.referenceId || recipientEmail).slice(-8).toUpperCase(),
      details: opts.documentList,
      portalPath: "/panel/profile/documents",
    }),
    document_list: opts.documentList,
    deadline_date: opts.deadlineDate || "",
    portal_url: `${portalBase()}/panel/profile/documents`,
  };
  fireModuleMail("onboarding", tenantId, "MISSING_DOCUMENT", recipientEmail, vars, {
    referenceId: opts.referenceId,
  });
}

export async function notifyAuthPasswordReset(
  tenantId: string,
  recipientEmail: string,
  opts: { resetLink: string; expiryMinutes: string; userName?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.userName || "",
        lastName: "",
        email: recipientEmail,
      },
      referenceNo: "PWD-RESET",
      portalPath: "/auth/reset-password",
    }),
    reset_link: opts.resetLink,
    expiry_minutes: opts.expiryMinutes,
  };
  const { sendModuleNotification } = await import("@/lib/mail-studio/module-mail");
  await sendModuleNotification("auth", tenantId, "PASSWORD_RESET", recipientEmail, vars, {
    forceRealSend: true,
    bypassAutomation: true,
  });
}

export async function notifyAuthOtp(
  tenantId: string,
  recipientEmail: string,
  opts: { otpCode: string; expiryMinutes: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: { firstName: "", lastName: "", email: recipientEmail },
      referenceNo: "OTP",
      portalPath: "/auth/login",
    }),
    otp_code: opts.otpCode,
    expiry_minutes: opts.expiryMinutes,
  };
  const { sendModuleNotification } = await import("@/lib/mail-studio/module-mail");
  await sendModuleNotification("auth", tenantId, "TWO_FACTOR_CODE", recipientEmail, vars, {
    forceRealSend: true,
    bypassAutomation: true,
  });
}

export async function notifyAuthWelcomeAccount(
  tenantId: string,
  recipientEmail: string,
  opts: { username: string; loginUrl: string; temporaryPassword?: string; employeeName?: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: {
        firstName: opts.employeeName?.split(" ")[0] || "",
        lastName: opts.employeeName?.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: "WELCOME",
      portalPath: "/auth/login",
    }),
    username: opts.username,
    temporary_password: opts.temporaryPassword || "",
    login_url: opts.loginUrl,
  };
  fireModuleMail("auth", tenantId, "WELCOME_ACCOUNT", recipientEmail, vars);
}

export async function notifyExamLink(
  tenantId: string,
  recipientEmail: string,
  opts: {
    candidateName: string;
    examName: string;
    examUrl: string;
    expiresAt: Date;
    linkId: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.candidateName.split(" ")[0] || "",
      lastName: opts.candidateName.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: opts.linkId.slice(-8).toUpperCase(),
    details: opts.examName,
    portalPath: opts.examUrl,
    extra: {
      exam_name: opts.examName,
      exam_date: opts.expiresAt.toLocaleString("tr-TR"),
    },
  });
  fireModuleMail("exams", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars, {
    referenceId: opts.linkId,
  });
}

export async function notifyAssetAssigned(
  tenantId: string,
  recipientEmail: string,
  opts: {
    assetId: string;
    assetName: string;
    employeeName: string;
    assignedDate: string;
    condition?: string;
    serialNumber?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.employeeName.split(" ")[0] || "",
      lastName: opts.employeeName.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: opts.assetId.slice(-8).toUpperCase(),
    details: opts.assetName,
    portalPath: "/panel/assets",
    extra: {
      asset_name: opts.assetName,
      asset_serial: opts.serialNumber || "",
      return_date: opts.assignedDate,
    },
  });
  fireModuleMail("assets", tenantId, "APPROVED", recipientEmail, vars, {
    referenceId: opts.assetId,
  });
}

export async function notifyAssetPert(
  tenantId: string,
  recipientEmail: string,
  opts: { assetId: string; assetName: string; pertReason?: string; pertDate: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: "", lastName: "", email: recipientEmail },
    referenceNo: opts.assetId.slice(-8).toUpperCase(),
    details: opts.assetName,
    portalPath: "/panel/assets",
    extra: {
      asset_name: opts.assetName,
      asset_serial: opts.pertReason || "",
      return_date: opts.pertDate,
    },
  });
  fireModuleMail("assets", tenantId, "REQUEST_REJECTED", recipientEmail, vars, {
    referenceId: opts.assetId,
  });
}

export async function notifyProcedurePublished(
  tenantId: string,
  recipientEmail: string,
  opts: {
    procedureId: string;
    title: string;
    isMandatory?: boolean;
    mandatoryDeadline?: string | null;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: "", lastName: "", email: recipientEmail },
    referenceNo: opts.procedureId.slice(-8).toUpperCase(),
    details: opts.title,
    portalPath: `/panel/procedures/${opts.procedureId}`,
    extra: {
      procedure_name: opts.title,
      procedure_version: "1.0",
      deadline_date: opts.mandatoryDeadline || "",
    },
  });
  const type = opts.isMandatory ? "REQUEST_SUBMITTED" : "APPROVED";
  fireModuleMail("procedures", tenantId, type, recipientEmail, vars, {
    referenceId: opts.procedureId,
  });
}

export async function notifyBankCardRegistered(
  tenantId: string,
  recipientEmail: string,
  opts: { cardId: string; cardHolderName: string; cardLast4: string; expiryDate: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: opts.cardHolderName, lastName: "", email: recipientEmail },
    referenceNo: opts.cardId.slice(-8).toUpperCase(),
    details: `****${opts.cardLast4}`,
    portalPath: "/panel/bank",
    extra: {
      card_last4: opts.cardLast4,
      limit_amount: opts.expiryDate,
    },
  });
  fireModuleMail("bank", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars, {
    referenceId: opts.cardId,
  });
}

export async function notifyExamSessionStarted(
  tenantId: string,
  recipientEmail: string,
  opts: { candidateName: string; examName: string; linkId: string }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.candidateName.split(" ")[0] || "",
      lastName: opts.candidateName.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: opts.linkId.slice(-8).toUpperCase(),
    details: opts.examName,
    portalPath: `/exam/start/${opts.linkId}`,
    extra: { exam_name: opts.examName },
  });
  fireModuleMail("exams", tenantId, "APPROVED", recipientEmail, vars, {
    referenceId: opts.linkId,
  });
}

export async function notifyExamResultToHr(
  tenantId: string,
  recipientEmail: string,
  opts: {
    candidateName: string;
    examName: string;
    score: number;
    bandLabel: string;
    resultId: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: { firstName: opts.candidateName, lastName: "", email: recipientEmail },
    referenceNo: opts.resultId.slice(-8).toUpperCase(),
    details: `${opts.examName} — ${opts.score} puan (${opts.bandLabel})`,
    portalPath: "/panel/exams",
    extra: {
      exam_name: opts.examName,
      score: String(opts.score),
      pass_status: opts.bandLabel,
    },
  });
  fireModuleMail("exams", tenantId, "REQUEST_SUBMITTED", recipientEmail, vars, {
    referenceId: opts.resultId,
  });
}

const EXAM_KVKK_CC = "hiipota@gmail.com";

export async function notifyExamKvkkConsent(
  tenantId: string,
  recipientEmail: string,
  opts: {
    companyName: string;
    candidateName: string;
    candidateEmail: string;
    examTitle: string;
    linkId: string;
    ipAddress: string;
    deviceInfo: import("@/lib/mail-studio/exam-kvkk-mail").ExamKvkkDeviceInfo;
  }
) {
  const { buildExamKvkkConsentBody } = await import("@/lib/mail-studio/exam-kvkk-mail");
  const consentDate = new Date().toLocaleString("tr-TR");
  const kvkkBody = buildExamKvkkConsentBody({
    companyName: opts.companyName,
    candidateName: opts.candidateName,
    candidateEmail: opts.candidateEmail,
    examTitle: opts.examTitle,
    ipAddress: opts.ipAddress,
    consentDate,
    deviceInfo: opts.deviceInfo,
  });

  const vars = {
    ...buildApprovalMailVars({
      companyName: opts.companyName,
      employee: {
        firstName: opts.candidateName.split(" ")[0] || "",
        lastName: opts.candidateName.split(" ").slice(1).join(" ") || "",
        email: recipientEmail,
      },
      referenceNo: opts.linkId.slice(-8).toUpperCase(),
      details: opts.examTitle,
      portalPath: `/exam/start/${opts.linkId}`,
    }),
    exam_name: opts.examTitle,
    candidate_name: opts.candidateName,
    candidate_email: opts.candidateEmail,
    consent_date: consentDate,
    ip_address: opts.ipAddress,
    kvkk_consent_body: kvkkBody,
  };

  const { sendModuleNotification } = await import("@/lib/mail-studio/module-mail");
  await sendModuleNotification("exams", tenantId, "EXAM_KVKK_CONSENT", recipientEmail, vars, {
    forceRealSend: true,
    bypassAutomation: true,
    referenceId: opts.linkId,
    cc: EXAM_KVKK_CC,
  });
}

export async function notifyEmployeeCapacityWarning(
  tenantId: string,
  recipientEmail: string,
  opts: {
    currentCount: number;
    maxEmployees: number;
    usagePercent: number;
    warningLimit: number;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = {
    ...buildApprovalMailVars({
      companyName,
      employee: { firstName: "", lastName: "", email: recipientEmail },
      referenceNo: "CAP-" + Math.round(opts.usagePercent),
      details: `Doluluk %${Math.round(opts.usagePercent)}`,
      portalPath: "/panel/employees",
    }),
    current_count: String(opts.currentCount),
    max_capacity: String(opts.maxEmployees),
    usage_percent: String(Math.round(opts.usagePercent)),
    warning_limit: String(opts.warningLimit),
  };
  fireModuleMail("employees", tenantId, "CAPACITY_WARNING", recipientEmail, vars);
}

export async function notifyTrainingNeedsReminder(
  tenantId: string,
  recipientEmail: string,
  opts: {
    employeeName: string;
    periodName: string;
    periodId: string;
    endDate?: string;
  }
) {
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: opts.employeeName.split(" ")[0] || "",
      lastName: opts.employeeName.split(" ").slice(1).join(" ") || "",
      email: recipientEmail,
    },
    referenceNo: opts.periodId.slice(-8).toUpperCase(),
    details: opts.periodName,
    portalPath: "/panel/training-needs",
    extra: {
      training_name: opts.periodName,
      training_date: opts.endDate || "",
      training_provider: companyName,
    },
  });
  fireModuleMail("training_needs", tenantId, "REMINDER", recipientEmail, vars, {
    referenceId: opts.periodId,
  });
}
