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
