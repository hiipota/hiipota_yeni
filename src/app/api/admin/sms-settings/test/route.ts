import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

/** POST /api/admin/sms-settings/test */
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

  let sms = body.smsSettings;
  if (!sms?.provider) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { smsSettings: true },
    });
    try {
      sms = JSON.parse(tenant?.smsSettings || "{}");
    } catch {
      sms = {};
    }
  }

  if (!sms?.provider) {
    await logSettingsChange({
      tenantId,
      userId: session.user.id,
      area: "INTEGRATION_TEST",
      summary: "SMS bağlantı testi başarısız",
      changes: { integration: "SMS", testResult: "Sağlayıcı seçilmemiş" },
    });
    return NextResponse.json(
      { success: false, error: "SMS sağlayıcı seçilmemiş" },
      { status: 400 }
    );
  }

  const provider = String(sms.provider).toLowerCase();
  if (provider === "twilio" && (!sms.accountSid || !sms.authToken)) {
    return NextResponse.json(
      { success: false, error: "Twilio için Account SID ve Auth Token gerekli" },
      { status: 400 }
    );
  }
  if (
    (provider === "netgsm" || provider === "iletimerkezi") &&
    !sms.apiKey &&
    !sms.username
  ) {
    return NextResponse.json(
      { success: false, error: "API kullanıcı bilgileri eksik" },
      { status: 400 }
    );
  }

  const devMode =
    process.env.DEV_SIMULATION === "true" ||
    process.env.NODE_ENV === "development";

  await logSettingsChange({
    tenantId,
    userId: session.user.id,
    area: "INTEGRATION_TEST",
    summary: devMode
      ? "SMS bağlantı testi simüle edildi"
      : "SMS ayar doğrulama testi başarılı",
    changes: {
      integration: "SMS",
      testResult: "Başarılı",
      provider: sms.provider,
    },
  });

  return NextResponse.json({
    success: true,
    simulated: devMode,
    message: devMode
      ? "Geliştirme modu: SMS testi simüle edildi"
      : "SMS ayarları format olarak geçerli (canlı gönderim henüz simüle)",
  });
}
