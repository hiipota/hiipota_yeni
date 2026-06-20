import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mailApproved, mailRejected, getCompanyName } from "@/lib/mail-studio/approval-mail";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { id } = await params;
    // @ts-ignore
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        template: {
          include: { fields: { orderBy: { order: "asc" } } }
        },
        requester: { select: { id: true, firstName: true, lastName: true, email: true } },
        assignee: { select: { id: true, firstName: true, lastName: true } },
        fieldValues: true,
        statusHistory: {
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: "desc" }
        },
        messages: {
          include: { user: { select: { firstName: true, lastName: true, id: true } } },
          orderBy: { createdAt: "asc" }
        },
        approver: { select: { id: true, firstName: true, lastName: true } }
      }
    });

    if (!ticket) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    // Authority check
    const isOwner = ticket.requesterId === session.user.id;
    const isAssignee = ticket.assigneeId === session.user.id;
    const isManager = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role);

    if (!isOwner && !isAssignee && !isManager) {
      return NextResponse.json({ error: "Bu talebi görüntüleme yetkiniz yok" }, { status: 403 });
    }

    return NextResponse.json(ticket);
  } catch (error) {
    console.error("[GET /api/tickets/[id]]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { status, assigneeId, note, priority } = body;

    // @ts-ignore
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        requester: { select: { id: true, firstName: true, lastName: true, email: true } },
        template: { select: { category: true, name: true } },
      },
    });
    if (!ticket) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    // Update logic
    const updateData: any = {};
    if (status && status !== ticket.status) {
      updateData.status = status;
      if (status === "RESOLVED") updateData.resolvedAt = new Date();
    }
    if (assigneeId !== undefined) updateData.assigneeId = assigneeId;
    if (priority !== undefined) updateData.priority = priority;

    // Approval Status Update
    const { approvalStatus } = body;
    if (approvalStatus && approvalStatus !== ticket.approvalStatus) {
       // Only approver or admin can change approval status
       const isApprover = ticket.approverId === session.user.id;
       const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session.user.role);
       if (!isApprover && !isAdmin) {
          return NextResponse.json({ error: "Onay durumunu değiştirme yetkiniz yok" }, { status: 403 });
       }
       updateData.approvalStatus = approvalStatus;
    }

    const updated = await prisma.$transaction(async (tx) => {
      // @ts-ignore
      const ticketUpdate = await tx.ticket.update({
        where: { id },
        data: updateData
      });

      if (status && status !== ticket.status) {
        // @ts-ignore
        await tx.ticketStatusHistory.create({
          data: {
            ticketId: id,
            userId: session.user.id,
            oldStatus: ticket.status,
            newStatus: status,
            note: note || "Durum güncellendi."
          }
        });

        // Notify requester if resolved or closed
        if (status === "RESOLVED" || status === "CLOSED") {
          await tx.notification.create({
            data: {
              userId: ticket.requesterId,
              title: "Talep Durumu Güncellendi",
              content: `"${ticket.subject}" başlıklı talebiniz ${status === "RESOLVED" ? "ÇÖZÜLDÜ" : "KAPATILDI"}.`,
              type: "SUCCESS",
              link: `/panel/tickets/${id}`
            }
          });
        }
      } else if (assigneeId !== undefined && assigneeId !== ticket.assigneeId) {
        // @ts-ignore
        await tx.ticketStatusHistory.create({
          data: {
            ticketId: id,
            userId: session.user.id,
            newStatus: ticket.status,
            note: `Atanan kişi değiştirildi.`
          }
        });

        // Notify new assignee
        if (assigneeId) {
          await tx.notification.create({
            data: {
              userId: assigneeId,
              title: "Yeni Talep Atandı",
              content: `"${ticket.subject}" başlıklı talep size atandı.`,
              type: "ACTION",
              link: `/panel/tickets/${id}`
            }
          });
        }
      } else if (approvalStatus && approvalStatus !== ticket.approvalStatus) {
        // @ts-ignore
        await tx.ticketStatusHistory.create({
          data: {
            ticketId: id,
            userId: session.user.id,
            newStatus: ticket.status,
            note: `Talep ${approvalStatus === "APPROVED" ? "ONAYLANDI" : "REDDEDİLDİ"}.`
          }
        });
      }

      return ticketUpdate;
    });

    if (approvalStatus && approvalStatus !== ticket.approvalStatus && ticket.requester?.email) {
      const companyName = await getCompanyName(ticket.tenantId);
      const mailCtx = {
        module: "tickets" as const,
        tenantId: ticket.tenantId,
        entityId: ticket.id,
        employee: {
          firstName: ticket.requester.firstName || "",
          lastName: ticket.requester.lastName || "",
          email: ticket.requester.email,
        },
        companyName,
        details: ticket.subject,
        portalPath: `/panel/tickets/${ticket.id}`,
        extra: {
          ticket_no: ticket.id.slice(-8).toUpperCase(),
          priority: ticket.priority || "MEDIUM",
          category: ticket.template?.category || ticket.template?.name || "",
        },
        referenceId: ticket.id,
      };
      if (approvalStatus === "APPROVED") {
        void mailApproved(mailCtx, ticket.requester.email);
      } else {
        void mailRejected(mailCtx, ticket.requester.email, note);
      }
    }

    return NextResponse.json(updated);
  } catch (error) {
    console.error("[PATCH /api/tickets/[id]]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
