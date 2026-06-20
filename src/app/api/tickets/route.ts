import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  mailOnRequestCreated,
  mailApproved,
  mailRejected,
  getCompanyName,
  resolveUserEmail,
} from "@/lib/mail-studio/approval-mail";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const role = session.user.role;

    let where: any = { tenantId };

    // Role-based filtering
    if (role === "EMPLOYEE") {
      where.requesterId = session.user.id;
    } else if (role === "COMPANY_ADMIN" || role === "SUPER_ADMIN") {
      // Sees everything in tenant (or everything if super)
      if (role !== "SUPER_ADMIN") where.tenantId = tenantId;
    }

    if (status) where.status = status;
    if (category) where.template = { category };

    // @ts-ignore
    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        template: { select: { name: true, category: true } },
        requester: { select: { firstName: true, lastName: true, email: true } },
        assignee: { select: { firstName: true, lastName: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(tickets);
  } catch (error) {
    console.error("[GET /api/tickets]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const body = await req.json();
    const { templateId, subject, description, priority, fieldValues } = body;

    if (!templateId || !subject) {
      return NextResponse.json({ error: "Şablon ve konu zorunludur" }, { status: 422 });
    }

    // @ts-ignore
    const template = await prisma.ticketTemplate.findUnique({
      where: { id: templateId },
      include: { fields: true }
    });

    if (!template) return NextResponse.json({ error: "Geçersiz şablon" }, { status: 422 });

    // 1. Mandatory Field Validation
    for (const field of template.fields) {
      const val = fieldValues[field.id];
      if (field.isRequired && (!val || (typeof val === "string" && val.trim() === ""))) {
        return NextResponse.json({ error: `${field.label} alanı zorunludur` }, { status: 422 });
      }
    }

    // 2. SLA Calculation
    let slaDueDate = null;
    if (template.slaHours) {
      slaDueDate = new Date();
      slaDueDate.setHours(slaDueDate.getHours() + template.slaHours);
    }

    // 3. Create Ticket
    const ticket = await prisma.$transaction(async (tx) => {
      // @ts-ignore
      const newTicket = await tx.ticket.create({
        data: {
          tenantId,
          templateId,
          requesterId: session.user.id,
          assigneeId: template.defaultAssigneeId,
          // @ts-ignore
          approverId: template.defaultApproverId,
          subject,
          description,
          priority: priority || "MEDIUM",
          slaDueDate,
          status: "OPEN"
        }
      });

      // Create field values
      const valuesToCreate = template.fields.map((field: any) => ({
        ticketId: newTicket.id,
        fieldId: field.id,
        value: String(fieldValues[field.id] || "")
      }));

      if (valuesToCreate.length > 0) {
        // @ts-ignore
        await tx.ticketFieldValue.createMany({
          data: valuesToCreate
        });
      }

      // Initial status history
      // @ts-ignore
      await tx.ticketStatusHistory.create({
        data: {
          ticketId: newTicket.id,
          userId: session.user.id,
          newStatus: "OPEN",
          note: "Talep oluşturuldu."
        }
      });

      // 4. Create Notifications (Popups)
      const notifications = [];
      if (newTicket.assigneeId) {
        notifications.push({
          userId: newTicket.assigneeId,
          title: "Yeni Talep Atandı",
          content: `${session.user.name} tarafından bir talep atandı: ${subject}`,
          type: "ACTION",
          link: `/panel/tickets/${newTicket.id}`
        });
      }
      // @ts-ignore
      if (newTicket.approverId) {
        notifications.push({
          // @ts-ignore
          userId: newTicket.approverId,
          title: "Talep Onayı Bekleniyor",
          content: `${session.user.name} onayınız için bir talep oluşturdu: ${subject}`,
          type: "ACTION",
          link: `/panel/tickets/${newTicket.id}`
        });
      }

      if (notifications.length > 0) {
        await tx.notification.createMany({ data: notifications });
      }

      return newTicket;
    });

    const requester = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { firstName: true, lastName: true, email: true },
    });
    if (requester) {
      const companyName = await getCompanyName(tenantId);
      const approverEmail = ticket.approverId
        ? await resolveUserEmail(ticket.approverId)
        : null;
      void mailOnRequestCreated(
        {
          module: "tickets",
          tenantId,
          entityId: ticket.id,
          employee: {
            firstName: requester.firstName || session.user.name?.split(" ")[0] || "",
            lastName: requester.lastName || session.user.name?.split(" ").slice(1).join(" ") || "",
            email: requester.email || session.user.email,
          },
          companyName,
          details: subject,
          portalPath: `/panel/tickets/${ticket.id}`,
          extra: {
            ticket_no: ticket.id.slice(-8).toUpperCase(),
            priority: priority || "MEDIUM",
            category: template.category || template.name,
          },
          referenceId: ticket.id,
        },
        { approverEmail }
      );
    }

    return NextResponse.json(ticket, { status: 201 });
  } catch (error) {
    console.error("[POST /api/tickets]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
