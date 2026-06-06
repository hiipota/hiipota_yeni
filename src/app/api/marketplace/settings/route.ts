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

    const settings = await prisma.marketplaceSettings.findUnique({
      where: { tenantId: session.user.tenantId }
    });

    return NextResponse.json({
      externalVisibilityEnabled: settings?.externalVisibilityEnabled || false
    });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const { externalVisibilityEnabled } = await req.json();

    const settings = await prisma.marketplaceSettings.upsert({
      where: { tenantId: session.user.tenantId },
      update: { externalVisibilityEnabled },
      create: { tenantId: session.user.tenantId, externalVisibilityEnabled }
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "UPDATE_SETTINGS", { externalVisibilityEnabled });

    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}