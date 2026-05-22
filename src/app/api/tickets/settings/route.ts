import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId! },
      select: { settingsJson: true }
    });

    const settings = JSON.parse(tenant?.settingsJson || "{}");
    const ticketSettings = settings.ticketModuleSettings || {
      reminderHours: 24,
      enableApproval: true,
      notifyRequesterOnStatusChange: true
    };

    return NextResponse.json(ticketSettings);
  } catch (error) {
    return NextResponse.json({ error: "Hata" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId! }
    });

    const settings = JSON.parse(tenant?.settingsJson || "{}");
    settings.ticketModuleSettings = {
      ...settings.ticketModuleSettings,
      ...body
    };

    await prisma.tenant.update({
      where: { id: session.user.tenantId! },
      data: { settingsJson: JSON.stringify(settings) }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Hata" }, { status: 500 });
  }
}
