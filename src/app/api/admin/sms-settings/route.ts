import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

/** GET /api/admin/sms-settings */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const tenantId = req.nextUrl.searchParams.get("tenantId");

  if (isSuperAdmin && !tenantId) {
    const tenants = await prisma.tenant.findMany({
      select: { id: true, name: true, smsSettings: true }
    });
    const results = tenants.map(t => {
        let sms = {};
        try { sms = JSON.parse(t.smsSettings || "{}"); } catch {}
        return { id: t.id, name: t.name, smsSettings: sms };
    });
    return NextResponse.json({ tenants: results });
  }

  const targetId = isSuperAdmin ? tenantId : session.user.tenantId;
  if (!targetId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetId },
    select: { smsSettings: true, name: true },
  });

  if (!tenant) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });

  let smsSettings = {};
  try { smsSettings = JSON.parse(tenant.smsSettings || "{}"); } catch {}

  return NextResponse.json({ smsSettings, tenantName: tenant.name });
}

/** PUT /api/admin/sms-settings */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const body = await req.json();
  const { tenantId: bodyTenantId, smsSettings } = body;

  const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { smsSettings: JSON.stringify(smsSettings) },
  });

  await logSettingsChange({
    tenantId,
    userId: session.user.id,
    area: "SMS",
    summary: "SMS ayarları güncellendi",
    changes: { provider: smsSettings?.provider, senderId: smsSettings?.senderId },
  });

  return NextResponse.json({ success: true });
}
