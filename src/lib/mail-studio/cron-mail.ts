import { prisma } from "@/lib/prisma";
import {
  notifyComplianceUnsigned,
  notifyCrmFollowup,
  notifySurveyReminder,
} from "@/lib/mail-studio/event-mail";

/** Vadesi bugün olan tamamlanmamış CRM hatırlatmaları */
export async function processDueCrmReminders() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const reminders = await prisma.crmReminder.findMany({
    where: {
      isCompleted: false,
      dueDate: { gte: startOfDay, lt: endOfDay },
    },
    include: {
      lead: { select: { id: true, companyName: true, contactName: true } },
      user: { select: { email: true } },
    },
    take: 100,
  });

  let sent = 0;
  for (const r of reminders) {
    const email = r.user?.email;
    if (!email) continue;
    void notifyCrmFollowup(r.tenantId, email, {
      leadName: r.lead.contactName || r.lead.companyName,
      leadId: r.leadId,
      note: r.description || r.title,
    });
    sent++;
  }
  return { checked: reminders.length, sent };
}

/** Bitiş tarihine 3 gün kalan aktif anketler — yanıt vermeyen çalışanlara hatırlatma */
export async function processSurveyReminders() {
  const now = new Date();
  const inThreeDays = new Date(now);
  inThreeDays.setDate(inThreeDays.getDate() + 3);
  const dayStart = new Date(inThreeDays.getFullYear(), inThreeDays.getMonth(), inThreeDays.getDate());
  const dayEnd = new Date(dayStart);
  dayEnd.setDate(dayEnd.getDate() + 1);

  const surveys = await prisma.survey.findMany({
    where: {
      status: "ACTIVE",
      endDate: { gte: dayStart, lt: dayEnd },
    },
    include: {
      responses: { select: { employeeId: true } },
      questions: { select: { id: true } },
    },
    take: 20,
  });

  let sent = 0;
  for (const survey of surveys) {
    const responded = new Set(
      survey.responses.map((r) => r.employeeId).filter(Boolean) as string[]
    );
    const employees = await prisma.employee.findMany({
      where: { tenantId: survey.tenantId, email: { not: null } },
      select: { id: true, email: true, firstName: true, lastName: true },
      take: 500,
    });

    const deadline = survey.endDate?.toLocaleDateString("tr-TR") || "";
    for (const emp of employees) {
      if (!emp.email || responded.has(emp.id)) continue;
      void notifySurveyReminder(survey.tenantId, emp.email, {
        surveyId: survey.id,
        surveyTitle: survey.title,
        deadlineDate: deadline,
        employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
      });
      sent++;
    }
  }
  return { surveys: surveys.length, sent };
}

/** Zorunlu imzalanmamış uyum belgeleri — haftalık cron hatırlatması */
export async function processComplianceReminders() {
  const tenants = await prisma.tenant.findMany({ select: { id: true }, take: 200 });
  let sent = 0;

  for (const tenant of tenants) {
    const requiredDocs = await prisma.consentDocument.findMany({
      where: { tenantId: tenant.id, isRequired: true, isArchived: false },
      select: { id: true, title: true, version: true },
    });
    if (requiredDocs.length === 0) continue;

    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id, email: { not: null } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        userConsents: {
          where: { isAccepted: true },
          select: { consentDocumentId: true },
        },
      },
      take: 500,
    });

    for (const emp of employees) {
      if (!emp.email) continue;
      const signed = new Set(emp.userConsents.map((c) => c.consentDocumentId));
      const missing = requiredDocs.filter((d: { id: string }) => !signed.has(d.id));
      if (missing.length === 0) continue;

      void notifyComplianceUnsigned(tenant.id, emp.email, {
        employeeName: `${emp.firstName} ${emp.lastName}`.trim(),
        documentTitles: missing.map((d: { title: string }) => d.title).join(", "),
        documentCount: String(missing.length),
      });
      sent++;
    }
  }
  return { sent };
}

export async function processAllMailReminders() {
  const [crm, surveys, compliance] = await Promise.all([
    processDueCrmReminders(),
    processSurveyReminders(),
    processComplianceReminders(),
  ]);
  return { crm, surveys, compliance };
}
