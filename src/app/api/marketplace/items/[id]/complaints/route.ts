/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logMarketplaceAction } from "@/lib/marketplace";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const { reason, note } = await req.json();

    if (!reason) {
      return NextResponse.json({ error: "Şikayet nedeni gereklidir." }, { status: 400 });
    }

    const item = await prisma.marketplaceItem.findUnique({
      where: { id }
    });

    if (!item) return NextResponse.json({ error: "İlan bulunamadı." }, { status: 404 });

    const complaint = await prisma.marketplaceComplaint.create({
      data: {
        itemId: id,
        reporterId: session.user.id,
        reason,
        note: note || null
      }
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "REPORT_ITEM", {
      itemId: id,
      complaintId: complaint.id,
      reason
    });

    // Notify module managers (Modül Sorumluları)
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { moduleManagers: true }
    });
    const managers = JSON.parse(tenant?.moduleManagers || "{}");
    const marketplaceManagers = managers.marketplace || [];

    for (const managerId of marketplaceManagers) {
      await prisma.notification.create({
        data: {
          userId: managerId,
          title: "Yeni İlan Şikayeti",
          content: `"${item.title}" başlıklı ilan şikayet edildi. Neden: ${reason}`,
          type: "ACTION",
          hasAction: true,
          category: "MARKETPLACE_COMPLAINT",
          targetId: complaint.id,
          link: "/panel/marketplace/admin"
        }
      });
    }

    return NextResponse.json({ success: true, complaint });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}