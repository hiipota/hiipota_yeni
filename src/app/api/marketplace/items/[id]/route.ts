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

    const item = await prisma.marketplaceItem.findUnique({
      where: { id },
      include: {
        owner: {
          select: {
            id: true,
            tenantId: true
          }
        }
      }
    });

    if (!item) {
      return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });
    }

    // Increment views count
    await prisma.marketplaceItem.update({
      where: { id },
      data: { viewsCount: { increment: 1 } }
    });

    const isMyItem = item.ownerId === session.user.id;
    const isExternal = item.tenantId !== session.user.tenantId;

    // Check if external visibility is authorized
    if (isExternal && !item.externalVisibility) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    // Anonymize
    const anonymizedItem = {
      ...item,
      ownerName: isMyItem ? "Siz" : "İlan Sahibi",
      ownerEmail: undefined,
      ownerPhone: undefined,
      isMine: isMyItem
    };

    return NextResponse.json(anonymizedItem);
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const { title, description, price, negotiable, photos, video, status, closeReason, closeDescription } = body;

    const item = await prisma.marketplaceItem.findUnique({
      where: { id }
    });

    if (!item) return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });

    const isOwner = item.ownerId === session.user.id;
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

    // Modül Sorumlusu kontrolü
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { moduleManagers: true }
    });
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const isModuleResponsible = (managers.marketplace || []).includes(session.user.id);

    if (!isOwner && !isSuperAdmin && !isCompanyAdmin && !isModuleResponsible) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    let updateData: any = {};

    if (status !== undefined) {
      updateData.status = status;
      if (status === "CLOSED" || status === "INACTIVE") {
        updateData.closeReason = closeReason || "Süreç Tamamlandı";
        updateData.closeDescription = closeDescription || "";
      }
    }

    if (isOwner) {
      if (title) {
        const checkTitle = await checkBannedWords(title);
        if (checkTitle.hasBanned) return NextResponse.json({ error: `İlan başlığı yasaklı kelime içeriyor: "${checkTitle.word}"` }, { status: 400 });
        updateData.title = title;
      }
      if (description) {
        const checkDesc = await checkBannedWords(description);
        if (checkDesc.hasBanned) return NextResponse.json({ error: `İlan açıklaması yasaklı kelime içeriyor: "${checkDesc.word}"` }, { status: 400 });
        updateData.description = description;
      }
      if (price !== undefined) updateData.price = parseFloat(price);
      if (negotiable !== undefined) updateData.negotiable = !!negotiable;
      if (photos !== undefined) updateData.photos = JSON.stringify(photos);
      if (video !== undefined) updateData.video = video;
    }

    const updatedItem = await prisma.marketplaceItem.update({
      where: { id },
      data: updateData
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "UPDATE_ITEM", {
      itemId: id,
      updatedFields: Object.keys(updateData)
    });

    return NextResponse.json({ success: true, item: updatedItem });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;

    const item = await prisma.marketplaceItem.findUnique({
      where: { id }
    });

    if (!item) return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });

    const isOwner = item.ownerId === session.user.id;
    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { moduleManagers: true }
    });
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const isModuleResponsible = (managers.marketplace || []).includes(session.user.id);

    if (!isOwner && !isSuperAdmin && !isCompanyAdmin && !isModuleResponsible) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    await prisma.marketplaceItem.delete({
      where: { id }
    });

    // Log the deletion
    await logMarketplaceAction(item.tenantId, session.user.id, "DELETE_ITEM", {
      itemId: id,
      deletedByAdmin: !isOwner
    });

    // Notify owner if deleted by admin/moderator
    if (!isOwner) {
      await prisma.notification.create({
        data: {
          userId: item.ownerId,
          title: "İlanınız Kaldırıldı",
          content: `"${item.title}" başlıklı ilanınız, platform kurallarına uymadığı gerekçesiyle yönetici tarafından kaldırılmıştır.`,
          type: "WARNING"
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}