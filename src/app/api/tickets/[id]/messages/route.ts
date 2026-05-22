import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const { id } = await params;
    const { content, attachmentsJson } = await req.json();

    if (!content) return NextResponse.json({ error: "Mesaj içeriği boş olamaz" }, { status: 400 });

    // @ts-ignore
    const ticket = await prisma.ticket.findUnique({ where: { id } });
    if (!ticket) return NextResponse.json({ error: "Talep bulunamadı" }, { status: 404 });

    // @ts-ignore
    const message = await prisma.ticketMessage.create({
      data: {
        ticketId: id,
        userId: session.user.id,
        content,
        attachmentsJson: attachmentsJson ? JSON.stringify(attachmentsJson) : null
      },
      include: {
        user: { select: { firstName: true, lastName: true } }
      }
    });

    // Notify the other party
    const recipientId = session.user.id === ticket.requesterId ? ticket.assigneeId : ticket.requesterId;
    if (recipientId) {
      await prisma.notification.create({
        data: {
          userId: recipientId,
          title: "Yeni Mesaj",
          content: `"${ticket.subject}" talebi hakkında yeni bir mesajınız var.`,
          type: "INFO",
          link: `/panel/tickets/${id}`
        }
      });
    }

    return NextResponse.json(message);
  } catch (error) {
    console.error("[POST /api/tickets/[id]/messages]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
