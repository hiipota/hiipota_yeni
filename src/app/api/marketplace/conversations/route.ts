/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userId = session.user.id;

    const conversations = await prisma.marketplaceConversation.findMany({
      where: {
        OR: [
          { buyerId: userId },
          { sellerId: userId }
        ]
      },
      include: {
        item: {
          select: {
            id: true,
            title: true,
            price: true,
            photos: true,
            status: true
          }
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1
        }
      },
      orderBy: { updatedAt: "desc" }
    });

    // Map conversation display details (Anonymize)
    const mapped = conversations.map(c => {
      const isBuyer = c.buyerId === userId;
      let displayUser = isBuyer ? "İlan Sahibi" : `Kullanıcı #${c.id.slice(-4)}`;
      
      const unreadCount = 0; // calculated client side or message status

      return {
        id: c.id,
        itemId: c.itemId,
        item: {
          ...c.item,
          photos: JSON.parse(c.item.photos || "[]")
        },
        displayUser,
        isBuyer,
        lastMessage: c.messages[0] || null,
        updatedAt: c.updatedAt
      };
    });

    return NextResponse.json(mapped);
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { itemId } = await req.json();
    if (!itemId) return NextResponse.json({ error: "İlan ID gereklidir." }, { status: 400 });

    const item = await prisma.marketplaceItem.findUnique({
      where: { id: itemId }
    });

    if (!item) return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });
    if (item.ownerId === session.user.id) {
      return NextResponse.json({ error: "Kendi ilanınız için mesajlaşma başlatamazsınız." }, { status: 400 });
    }

    // Check existing conversation
    let conv = await prisma.marketplaceConversation.findUnique({
      where: {
        itemId_buyerId: {
          itemId,
          buyerId: session.user.id
        }
      }
    });

    if (!conv) {
      conv = await prisma.marketplaceConversation.create({
        data: {
          itemId,
          buyerId: session.user.id,
          sellerId: item.ownerId
        }
      });
    }

    return NextResponse.json({ success: true, conversationId: conv.id });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}