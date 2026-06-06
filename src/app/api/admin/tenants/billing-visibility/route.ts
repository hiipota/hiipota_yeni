import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const { tenantId, action, customText, customPlans } = await req.json();

  if (!tenantId && action !== "update") {
    return NextResponse.json({ error: "Eksik parametre: tenantId" }, { status: 400 });
  }

  // If superadmin wants to update global or default, let's just stick to per-tenant updates
  if (!tenantId) return NextResponse.json({ error: "Lütfen Tenant ID girin" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });

  let settings: any = {};
  try {
    if (tenant.settingsJson) {
      settings = JSON.parse(tenant.settingsJson);
    }
  } catch (e) {}

  if (action === "open") {
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    settings["billingVisibleUntil"] = expiresAt.toISOString();
  } else if (action === "close") {
    settings["billingVisibleUntil"] = null;
  }

  if (customText !== undefined) settings["billingCustomText"] = customText;
  if (customPlans !== undefined) settings["billingCustomPlans"] = customPlans;

  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      settingsJson: JSON.stringify(settings)
    }
  });

  return NextResponse.json({ success: true, settings });
}