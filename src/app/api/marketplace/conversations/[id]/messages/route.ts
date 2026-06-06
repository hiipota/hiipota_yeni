/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkBannedWords, logMarketplaceAction } from "@/lib/marketplace";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;

    const conv = await prisma.marketplaceConversation.findUnique({
      where: { id }
    });

    if (!conv) return NextResponse.json({ error: "Konuşma bulunamadı." }, { status: 404 });
    if (conv.buyerId !== session.user.id && conv.sellerId !== session.user.id) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    // Mark messages sent by other user as read
    await prisma.marketplaceMessage.updateMany({
      where: {
        conversationId: id,
        senderId: { not: session.user.id },
        isRead: false
      },
      data: { isRead: true }
    });

    const messages = await prisma.marketplaceMessage.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" }
    });

    return NextResponse.json(messages);
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const { content } = await req.json();

    if (!content) return NextResponse.json({ error: "Mesaj içeriği boş olamaz." }, { status: 400 });

    const conv = await prisma.marketplaceConversation.findUnique({
      where: { id },
      include: {
        item: { select: { title: true, ownerId: true } }
      }
    });

    if (!conv) return NextResponse.json({ error: "Konuşma bulunamadı." }, { status: 404 });
    if (conv.buyerId !== session.user.id && conv.sellerId !== session.user.id) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    // Check banned words
    const checkMsg = await checkBannedWords(content);
    if (checkMsg.hasBanned) {
      return NextResponse.json({ error: `Mesajınız uygunsuz/yasaklı kelimeler içeriyor: "${checkMsg.word}"` }, { status: 400 });
    }

    const message = await prisma.marketplaceMessage.create({
      data: {
        conversationId: id,
        senderId: session.user.id,
        content
      }
    });

    // Update conversation timestamp
    await prisma.marketplaceConversation.update({
      where: { id },
      data: { updatedAt: new Date() }
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "SEND_MESSAGE", {
      conversationId: id,
      messageId: message.id
    });

    // Send application notification to the recipient
    const recipientId = conv.buyerId === session.user.id ? conv.sellerId : conv.buyerId;
    
    // Check if recipient is inactive/suspended
    // wait, we suspended listing, not users.

    await prisma.notification.create({
      data: {
        userId: recipientId,
        title: "Yeni Marketplace Mesajı",
        content: `"${conv.item.title}" ilanınız için yeni bir mesaj aldınız.`,
        type: "INFO",
        link: `/panel/marketplace/messages?convId=${id}`
      }
    });

    return NextResponse.json({ success: true, message });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}