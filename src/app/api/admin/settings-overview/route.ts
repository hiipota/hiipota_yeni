import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TOGGLEABLE_MODULES } from "@/lib/menu-definitions";

function parseJson(raw: string | null | undefined): Record<string, unknown> {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

function computeSecurityScore(tenant: {
  twoFactorMode: string | null;
  maxFailedAttempts: number | null;
  passwordExpiryDays: number | null;
  lockoutDurationMinutes: number | null;
  idleTimeoutMinutes: number | null;
}): { score: number; label: string; details: { label: string; ok: boolean }[] } {
  const details = [
    {
      label: "2FA etkin",
      ok: !!tenant.twoFactorMode && tenant.twoFactorMode !== "NONE",
    },
    {
      label: "Deneme limiti (≤5)",
      ok: (tenant.maxFailedAttempts ?? 99) <= 5,
    },
    {
      label: "Şifre yenileme süresi",
      ok: (tenant.passwordExpiryDays ?? 0) > 0,
    },
    {
      label: "Hesap kilitleme süresi",
      ok: (tenant.lockoutDurationMinutes ?? 0) >= 5,
    },
    {
      label: "Oturum zaman aşımı",
      ok: (tenant.idleTimeoutMinutes ?? 0) > 0,
    },
  ];

  const score = Math.round(
    (details.filter((d) => d.ok).length / details.length) * 100
  );

  let label = "Geliştirilmeli";
  if (score >= 80) label = "Optimal Seviye";
  else if (score >= 60) label = "İyi Seviye";
  else if (score >= 40) label = "Orta Seviye";

  return { score, label, details };
}

function countIntegrations(tenant: {
  smtpSettings: string | null;
  smsSettings: string | null;
  aiAssistantEnabled: boolean | null;
  useCompanyAi: boolean | null;
  settingsJson: string | null;
}): { count: number; items: string[] } {
  const items: string[] = [];
  const smtp = parseJson(tenant.smtpSettings);
  const sms = parseJson(tenant.smsSettings);
  const settings = parseJson(tenant.settingsJson);

  if (smtp.host) items.push("SMTP");
  if (sms.provider || sms.apiKey || sms.username) items.push("SMS");
  if (tenant.aiAssistantEnabled || tenant.useCompanyAi) items.push("AI Asistan");
  if (settings.slackWebhook) items.push("Slack");
  if (settings.apiKey) items.push("Geliştirici API");

  return { count: items.length, items };
}

function licenseLabel(licenseEnd: Date | null, appVersion: string | null): {
  value: string;
  subtitle: string;
  daysLeft: number | null;
} {
  if (!licenseEnd) {
    return {
      value: appVersion ? `v${appVersion}` : "Standart",
      subtitle: "Bitiş tarihi tanımlı değil",
      daysLeft: null,
    };
  }

  const daysLeft = Math.ceil(
    (licenseEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  let value = "Aktif";
  if (daysLeft <= 0) value = "Süresi Doldu";
  else if (daysLeft <= 30) value = "Yenileme Yakın";

  return {
    value,
    subtitle: appVersion ? `v${appVersion}` : `${daysLeft} gün kaldı`,
    daysLeft,
  };
}

/** GET /api/admin/settings-overview — Ayarlar genel bakış kartları için canlı özet */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const role = session.user.role;
  const isSuperAdmin = role === "SUPER_ADMIN";
  const isAdmin =
    isSuperAdmin || role === "COMPANY_ADMIN" || role === "HR_ADMIN";

  if (!isAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const tenantIdParam = req.nextUrl.searchParams.get("tenantId");
  const targetId = isSuperAdmin ? tenantIdParam : session.user.tenantId;

  if (!targetId) {
    if (isSuperAdmin) {
      const tenants = await prisma.tenant.findMany({
        where: { isActive: true },
        select: {
          twoFactorMode: true,
          maxFailedAttempts: true,
          passwordExpiryDays: true,
          lockoutDurationMinutes: true,
          idleTimeoutMinutes: true,
          smtpSettings: true,
          smsSettings: true,
          aiAssistantEnabled: true,
          useCompanyAi: true,
          settingsJson: true,
          activeModules: true,
          licenseEnd: true,
          appVersion: true,
        },
      });

      if (tenants.length === 0) {
        return NextResponse.json({
          securityScore: 0,
          securityLabel: "Veri yok",
          securityDetails: [],
          integrationCount: 0,
          integrationItems: [],
          activeModuleCount: 0,
          totalToggleableModules: TOGGLEABLE_MODULES.length,
          licenseValue: "—",
          licenseSubtitle: "Şirket seçin",
          licenseDaysLeft: null,
        });
      }

      const avgSecurity = Math.round(
        tenants.reduce(
          (sum, t) => sum + computeSecurityScore(t).score,
          0
        ) / tenants.length
      );
      const allIntegrations = new Set<string>();
      tenants.forEach((t) =>
        countIntegrations(t).items.forEach((i) => allIntegrations.add(i))
      );
      const avgModules = Math.round(
        tenants.reduce((sum, t) => {
          try {
            return sum + JSON.parse(t.activeModules || "[]").length;
          } catch {
            return sum;
          }
        }, 0) / tenants.length
      );

      return NextResponse.json({
        securityScore: avgSecurity,
        securityLabel:
          avgSecurity >= 80
            ? "Ortalama Optimal"
            : avgSecurity >= 60
              ? "Ortalama İyi"
              : "Ortalama Geliştirilmeli",
        securityDetails: [],
        integrationCount: allIntegrations.size,
        integrationItems: Array.from(allIntegrations),
        activeModuleCount: avgModules,
        totalToggleableModules: TOGGLEABLE_MODULES.length,
        licenseValue: `${tenants.length} Şirket`,
        licenseSubtitle: "Tüm tenant özeti",
        licenseDaysLeft: null,
        isAggregate: true,
      });
    }

    return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetId },
    select: {
      twoFactorMode: true,
      maxFailedAttempts: true,
      passwordExpiryDays: true,
      lockoutDurationMinutes: true,
      idleTimeoutMinutes: true,
      smtpSettings: true,
      smsSettings: true,
      aiAssistantEnabled: true,
      useCompanyAi: true,
      settingsJson: true,
      activeModules: true,
      licenseEnd: true,
      appVersion: true,
    },
  });

  if (!tenant) {
    return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });
  }

  const security = computeSecurityScore(tenant);
  const integrations = countIntegrations(tenant);
  const license = licenseLabel(tenant.licenseEnd, tenant.appVersion);

  let activeModuleCount = 0;
  try {
    activeModuleCount = JSON.parse(tenant.activeModules || "[]").length;
  } catch {
    activeModuleCount = 0;
  }

  return NextResponse.json({
    securityScore: security.score,
    securityLabel: security.label,
    securityDetails: security.details,
    integrationCount: integrations.count,
    integrationItems: integrations.items,
    activeModuleCount,
    totalToggleableModules: TOGGLEABLE_MODULES.length,
    licenseValue: license.value,
    licenseSubtitle: license.subtitle,
    licenseDaysLeft: license.daysLeft,
    isAggregate: false,
  });
}
