/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logMarketplaceAction } from "@/lib/marketplace";
import { notifyMarketplaceOffer } from "@/lib/mail-studio/event-mail";
import { resolveUserEmail } from "@/lib/mail-studio/approval-mail";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const { action, amount } = await req.json(); // action: "CREATE", "ACCEPT", "REJECT", "COUNTER"

    const conv = await prisma.marketplaceConversation.findUnique({
      where: { id },
      include: {
        item: { select: { title: true, price: true, ownerId: true } }
      }
    });

    if (!conv) return NextResponse.json({ error: "Konuşma bulunamadı." }, { status: 404 });
    if (conv.buyerId !== session.user.id && conv.sellerId !== session.user.id) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    const recipientId = conv.buyerId === session.user.id ? conv.sellerId : conv.buyerId;

    if (action === "CREATE") {
      if (!amount || isNaN(amount) || amount <= 0) {
        return NextResponse.json({ error: "Geçersiz teklif tutarı." }, { status: 400 });
      }

      // Check active offer
      const activeOffer = await prisma.marketplaceOffer.findFirst({
        where: { conversationId: id, status: "PENDING" }
      });
      if (activeOffer) {
        return NextResponse.json({ error: "Hali hazırda bekleyen bir teklif var." }, { status: 400 });
      }

      const offer = await prisma.marketplaceOffer.create({
        data: {
          conversationId: id,
          senderId: session.user.id,
          amount: parseFloat(amount),
          status: "PENDING"
        }
      });

      // System message
      await prisma.marketplaceMessage.create({
        data: {
          conversationId: id,
          senderId: session.user.id,
          content: `Fiyat Teklifi Gönderildi: ${parseFloat(amount).toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}`
        }
      });

      await prisma.notification.create({
        data: {
          userId: recipientId,
          title: "Yeni Fiyat Teklifi",
          content: `"${conv.item.title}" için ${parseFloat(amount).toLocaleString("tr-TR")} teklif verildi.`,
          type: "INFO",
          link: `/panel/marketplace/messages?convId=${id}`
        }
      });

      await logMarketplaceAction(session.user.tenantId, session.user.id, "SEND_OFFER", { offerId: offer.id, amount });

      const recipientEmail = await resolveUserEmail(recipientId);
      if (recipientEmail && session.user.tenantId) {
        void notifyMarketplaceOffer(session.user.tenantId, recipientEmail, {
          type: "REQUEST_SUBMITTED",
          itemTitle: conv.item.title,
          amount: parseFloat(amount),
          conversationId: id,
          referenceId: offer.id,
        });
      }

      return NextResponse.json({ success: true, offer });

    } else {
      // Find latest pending offer
      const latestOffer = await prisma.marketplaceOffer.findFirst({
        where: { conversationId: id, status: "PENDING" },
        orderBy: { createdAt: "desc" }
      });

      if (!latestOffer) return NextResponse.json({ error: "Bekleyen teklif bulunamadı." }, { status: 404 });

      if (action === "ACCEPT") {
        if (latestOffer.senderId === session.user.id) {
          return NextResponse.json({ error: "Kendi teklifinizi kabul edemezsiniz." }, { status: 400 });
        }

        await prisma.marketplaceOffer.update({
          where: { id: latestOffer.id },
          data: { status: "ACCEPTED" }
        });

        await prisma.marketplaceMessage.create({
          data: {
            conversationId: id,
            senderId: session.user.id,
            content: `Teklif Kabul Edildi: ${latestOffer.amount.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}`
          }
        });

        await prisma.notification.create({
          data: {
            userId: recipientId,
            title: "Teklif Kabul Edildi",
            content: `"${conv.item.title}" için gönderdiğiniz teklif kabul edildi!`,
            type: "SUCCESS",
            link: `/panel/marketplace/messages?convId=${id}`
          }
        });

        await logMarketplaceAction(session.user.tenantId, session.user.id, "ACCEPT_OFFER", { offerId: latestOffer.id });
        const recipientEmail = await resolveUserEmail(recipientId);
        if (recipientEmail && session.user.tenantId) {
          void notifyMarketplaceOffer(session.user.tenantId, recipientEmail, {
            type: "APPROVED",
            itemTitle: conv.item.title,
            amount: latestOffer.amount,
            conversationId: id,
            referenceId: latestOffer.id,
          });
        }
        return NextResponse.json({ success: true });

      } else if (action === "REJECT") {
        if (latestOffer.senderId === session.user.id) {
          return NextResponse.json({ error: "Kendi teklifinizi reddedemezsiniz." }, { status: 400 });
        }

        await prisma.marketplaceOffer.update({
          where: { id: latestOffer.id },
          data: { status: "REJECTED" }
        });

        await prisma.marketplaceMessage.create({
          data: {
            conversationId: id,
            senderId: session.user.id,
            content: "Teklif Reddedildi."
          }
        });

        await prisma.notification.create({
          data: {
            userId: recipientId,
            title: "Teklif Reddedildi",
            content: `"${conv.item.title}" için gönderdiğiniz teklif reddedildi.`,
            type: "INFO",
            link: `/panel/marketplace/messages?convId=${id}`
          }
        });

        await logMarketplaceAction(session.user.tenantId, session.user.id, "REJECT_OFFER", { offerId: latestOffer.id });
        const recipientEmail = await resolveUserEmail(recipientId);
        if (recipientEmail && session.user.tenantId) {
          void notifyMarketplaceOffer(session.user.tenantId, recipientEmail, {
            type: "REQUEST_REJECTED",
            itemTitle: conv.item.title,
            amount: latestOffer.amount,
            conversationId: id,
            referenceId: latestOffer.id,
          });
        }
        return NextResponse.json({ success: true });

      } else if (action === "COUNTER") {
        if (!amount || isNaN(amount) || amount <= 0) {
          return NextResponse.json({ error: "Geçersiz karşı teklif tutarı." }, { status: 400 });
        }

        if (latestOffer.senderId === session.user.id) {
          return NextResponse.json({ error: "Kendi teklifinize karşı teklif sunamazsınız." }, { status: 400 });
        }

        // Close current offer by countering
        await prisma.marketplaceOffer.update({
          where: { id: latestOffer.id },
          data: { status: "COUNTERED", counterAmount: parseFloat(amount) }
        });

        // Create new pending counter-offer
        const newOffer = await prisma.marketplaceOffer.create({
          data: {
            conversationId: id,
            senderId: session.user.id,
            amount: parseFloat(amount),
            status: "PENDING"
          }
        });

        await prisma.marketplaceMessage.create({
          data: {
            conversationId: id,
            senderId: session.user.id,
            content: `Karşı Teklif Gönderildi: ${parseFloat(amount).toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}`
          }
        });

        await prisma.notification.create({
          data: {
            userId: recipientId,
            title: "Yeni Karşı Teklif",
            content: `"${conv.item.title}" için ${parseFloat(amount).toLocaleString("tr-TR")} tutarında karşı teklif geldi.`,
            type: "INFO",
            link: `/panel/marketplace/messages?convId=${id}`
          }
        });

        await logMarketplaceAction(session.user.tenantId, session.user.id, "COUNTER_OFFER", {
          oldOfferId: latestOffer.id,
          newOfferId: newOffer.id,
          amount
        });

        const recipientEmail = await resolveUserEmail(recipientId);
        if (recipientEmail && session.user.tenantId) {
          void notifyMarketplaceOffer(session.user.tenantId, recipientEmail, {
            type: "REQUEST_SUBMITTED",
            itemTitle: conv.item.title,
            amount: parseFloat(amount),
            conversationId: id,
            referenceId: newOffer.id,
          });
        }

        return NextResponse.json({ success: true, offer: newOffer });
      }
    }

    return NextResponse.json({ error: "Geçersiz işlem." }, { status: 400 });
  } catch (error: any) {
    console.error("[OFFERS_POST_ERROR]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}