import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifySmtpSettings, SmtpSettings } from "@/lib/mailer";
import { logSettingsChange } from "@/lib/settings-audit";

/** POST /api/admin/smtp-settings/test */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";
  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const body = await req.json();
  const tenantId = isSuperAdmin ? body.tenantId : session.user.tenantId;
  if (!tenantId) {
    return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });
  }

  let smtpSettings: SmtpSettings | null = body.smtpSettings ?? null;

  if (!smtpSettings?.host) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { smtpSettings: true },
    });
    try {
      smtpSettings = JSON.parse(tenant?.smtpSettings || "{}");
    } catch {
      smtpSettings = null;
    }
  } else if (smtpSettings.password === "        ") {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { smtpSettings: true },
    });
    try {
      const current = JSON.parse(tenant?.smtpSettings || "{}");
      smtpSettings = { ...smtpSettings, password: current.password };
    } catch {
      /* keep as is */
    }
  }

  const result = await verifySmtpSettings(smtpSettings);
  if (!result.success) {
    await logSettingsChange({
      tenantId,
      userId: session.user.id,
      area: "INTEGRATION_TEST",
      summary: "SMTP bağlantı testi başarısız",
      changes: {
        integration: "SMTP",
        testResult: result.error || "Bağlantı hatası",
        host: smtpSettings?.host,
      },
    });
    return NextResponse.json(
      { success: false, error: result.error || "SMTP bağlantısı başarısız" },
      { status: 400 }
    );
  }

  await logSettingsChange({
    tenantId,
    userId: session.user.id,
    area: "INTEGRATION_TEST",
    summary: result.simulated
      ? "SMTP bağlantı testi simüle edildi"
      : "SMTP bağlantı testi başarılı",
    changes: {
      integration: "SMTP",
      testResult: "Başarılı",
      host: smtpSettings?.host,
    },
  });

  return NextResponse.json({
    success: true,
    simulated: result.simulated ?? false,
    message: result.simulated
      ? "Geliştirme modu: bağlantı simüle edildi"
      : "SMTP sunucusuna başarıyla bağlanıldı",
  });
}
