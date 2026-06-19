import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

/** GET /api/admin/smtp-settings */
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
      select: { id: true, name: true, smtpSettings: true }
    });
    const results = tenants.map(t => {
        let smtp = {};
        try { smtp = JSON.parse(t.smtpSettings || "{}"); } catch {}
        return { id: t.id, name: t.name, smtpSettings: smtp };
    });
    return NextResponse.json({ tenants: results });
  }

  const targetId = isSuperAdmin ? tenantId : session.user.tenantId;
  if (!targetId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetId },
    select: { smtpSettings: true, name: true },
  });

  if (!tenant) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });

  let smtpSettings = {};
  try { smtpSettings = JSON.parse(tenant.smtpSettings || "{}"); } catch {}

  return NextResponse.json({ smtpSettings, tenantName: tenant.name });
}

/** PUT /api/admin/smtp-settings */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const body = await req.json();
  const { tenantId: bodyTenantId, smtpSettings } = body;

  const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  // Eğer şifre maskeli gelirse mevcut şifreyi koru
  const existing = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { smtpSettings: true } });
  let currentSettings: any = {};
  try { currentSettings = JSON.parse(existing?.smtpSettings ?? "{}"); } catch {}

  const finalSettings = {
    ...smtpSettings,
    password: smtpSettings.password === "        " ? currentSettings.password : smtpSettings.password,
  };

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { smtpSettings: JSON.stringify(finalSettings) },
  });

  await logSettingsChange({
    tenantId,
    userId: session.user.id,
    area: "SMTP",
    summary: "SMTP ayarları güncellendi",
    changes: { host: finalSettings.host, port: finalSettings.port, fromEmail: finalSettings.fromEmail },
  });

  return NextResponse.json({ success: true });
}
