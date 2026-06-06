/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logMarketplaceAction } from "@/lib/marketplace";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { moduleManagers: true }
    });
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const isModuleResponsible = (managers.marketplace || []).includes(session.user.id);

    if (!isSuperAdmin && !isCompanyAdmin && !isModuleResponsible) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    let whereClause: any = {};
    if (!isSuperAdmin) {
      whereClause.item = { tenantId: session.user.tenantId };
    }

    const complaints = await prisma.marketplaceComplaint.findMany({
      where: whereClause,
      include: {
        item: {
          select: {
            id: true,
            title: true,
            price: true,
            status: true,
            ownerId: true
          }
        },
        reporter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(complaints);
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { moduleManagers: true }
    });
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const isModuleResponsible = (managers.marketplace || []).includes(session.user.id);

    if (!isSuperAdmin && !isCompanyAdmin && !isModuleResponsible) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
    }

    const { complaintId, action, reason } = await req.json(); // action: "RESOLVE", "DISMISS", "SUSPEND_ITEM"

    const complaint = await prisma.marketplaceComplaint.findUnique({
      where: { id: complaintId },
      include: { item: true }
    });

    if (!complaint) return NextResponse.json({ error: "Şikayet bulunamadı." }, { status: 404 });

    if (action === "DISMISS") {
      await prisma.marketplaceComplaint.update({
        where: { id: complaintId },
        data: { status: "DISMISSED" }
      });
      await logMarketplaceAction(session.user.tenantId, session.user.id, "DISMISS_COMPLAINT", { complaintId });
    } else if (action === "RESOLVE") {
      await prisma.marketplaceComplaint.update({
        where: { id: complaintId },
        data: { status: "RESOLVED" }
      });
      await logMarketplaceAction(session.user.tenantId, session.user.id, "RESOLVE_COMPLAINT", { complaintId });
    } else if (action === "SUSPEND_ITEM") {
      // Deactivate the item (suspend item instead of user)
      await prisma.marketplaceItem.update({
        where: { id: complaint.itemId },
        data: {
          status: "INACTIVE",
          closeReason: reason || "Geçici Olarak Yayından Kaldırıldı",
          closeDescription: "Moderatör tarafından şikayet üzerine geçici olarak askıya alınmıştır."
        }
      });

      await prisma.marketplaceComplaint.update({
        where: { id: complaintId },
        data: { status: "RESOLVED" }
      });

      await prisma.notification.create({
        data: {
          userId: complaint.item.ownerId,
          title: "İlanınız Askıya Alındı",
          content: `"${complaint.item.title}" başlıklı ilanınız şikayetler doğrultusunda moderatör tarafından askıya alınmıştır. Sebep: ${reason || "Geçici Olarak Yayından Kaldırıldı"}`,
          type: "WARNING"
        }
      });

      await logMarketplaceAction(session.user.tenantId, session.user.id, "SUSPEND_ITEM", {
        itemId: complaint.itemId,
        complaintId,
        reason
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}