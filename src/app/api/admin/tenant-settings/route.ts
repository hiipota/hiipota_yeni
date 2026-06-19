export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";
import { SYSTEM_LOADER_TENANT_ID } from "@/lib/loader-settings";

function parseSettings(raw: string | null | undefined) {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

async function ensureSystemLoaderTenant() {
  await prisma.tenant.upsert({
    where: { id: SYSTEM_LOADER_TENANT_ID },
    create: {
      id: SYSTEM_LOADER_TENANT_ID,
      slug: "system",
      name: "Sistem Varsayılanları",
      isActive: true,
    },
    update: {},
  });
}

function resolveSettingsTenantId(
  role: string,
  sessionTenantId: string | null | undefined,
  queryTenantId: string | null
): string | null {
  if (queryTenantId) return queryTenantId;
  if (role === "SUPER_ADMIN") {
    return sessionTenantId || SYSTEM_LOADER_TENANT_ID;
  }
  return sessionTenantId ?? null;
}

async function updateTenantSettings(
  tenantId: string,
  newSettings: Record<string, unknown>,
  capacityWarningLimit?: number
) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { settingsJson: true },
  });
  const merged = { ...parseSettings(tenant?.settingsJson), ...newSettings };
  const updateData: { settingsJson: string; capacityWarningLimit?: number } = {
    settingsJson: JSON.stringify(merged),
  };
  if (capacityWarningLimit !== undefined) {
    updateData.capacityWarningLimit = parseInt(String(capacityWarningLimit), 10);
  }
  await prisma.tenant.update({ where: { id: tenantId }, data: updateData });
}

/** GET /api/admin/tenant-settings */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const targetTenantId = resolveSettingsTenantId(
    session.user.role,
    session.user.tenantId,
    searchParams.get("tenantId")
  );

  if (!targetTenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetTenantId },
    select: { settingsJson: true, capacityWarningLimit: true },
  });

  if (!tenant && targetTenantId === SYSTEM_LOADER_TENANT_ID) {
    return NextResponse.json({ capacityWarningLimit: 85 });
  }

  if (!tenant) {
    return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });
  }

  const settings = parseSettings(tenant.settingsJson);
  settings.capacityWarningLimit = tenant.capacityWarningLimit ?? 85;

  return NextResponse.json(settings);
}

/** PATCH /api/admin/tenant-settings — tek, çoklu veya tüm şirketler (+ süper admin / sistem) */
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN"];
  if (!MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Sadece yöneticiler ayarları değiştirebilir" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const applyAll =
    isSuperAdmin &&
    (searchParams.get("applyAll") === "true" || searchParams.get("applyMode") === "all");

  const targetTenantId = resolveSettingsTenantId(
    session.user.role,
    session.user.tenantId,
    isSuperAdmin ? searchParams.get("tenantId") : null
  );

  try {
    const body = await req.json();
    const { capacityWarningLimit, tenantIds: bodyTenantIds, ...newSettings } = body;
    const tenantIds: string[] = Array.isArray(bodyTenantIds)
      ? bodyTenantIds.filter((id): id is string => typeof id === "string" && id.length > 0)
      : [];

    let targetIds: string[] = [];

    if (applyAll) {
      await ensureSystemLoaderTenant();
      const all = await prisma.tenant.findMany({ select: { id: true } });
      targetIds = all.map((t) => t.id);
      const extras = [SYSTEM_LOADER_TENANT_ID, session.user.tenantId].filter(
        (id): id is string => typeof id === "string" && id.length > 0
      );
      targetIds = [...new Set([...targetIds, ...extras])];
    } else if (tenantIds.length > 0 && isSuperAdmin) {
      targetIds = [...new Set(tenantIds)];
    } else if (targetTenantId) {
      targetIds = [targetTenantId];
    }

    if (targetIds.length === 0) {
      return NextResponse.json({ error: "Güncellenecek şirket bulunamadı" }, { status: 400 });
    }

    const referenceTenant = await prisma.tenant.findUnique({
      where: { id: targetIds[0] },
      select: { settingsJson: true },
    });
    const beforeSettings = parseSettings(referenceTenant?.settingsJson);
    const previousChanges: Record<string, unknown> = {};
    for (const key of Object.keys(newSettings)) {
      if (beforeSettings[key] !== undefined) {
        previousChanges[key] = beforeSettings[key];
      }
    }

    for (const id of targetIds) {
      await updateTenantSettings(id, newSettings, capacityWarningLimit);
    }

    const loaderKeys = Object.keys(newSettings).filter((k) => k.startsWith("loader"));
    if (loaderKeys.length > 0) {
      const loaderChanges = Object.fromEntries(
        loaderKeys.map((k) => [k, newSettings[k]])
      );
      const loaderPrevious = Object.fromEntries(
        loaderKeys
          .filter((k) => previousChanges[k] !== undefined)
          .map((k) => [k, previousChanges[k]])
      );
      await logSettingsChange({
        tenantId: targetIds[0],
        userId: session.user.id,
        area: "LOADER",
        summary:
          targetIds.length > 1
            ? `Yükleyici ayarları ${targetIds.length} hedefe uygulandı (süper admin dahil)`
            : "Yükleyici ayarları güncellendi",
        changes: loaderChanges,
        previousChanges: loaderPrevious,
      });
    }

    return NextResponse.json({
      success: true,
      updatedCount: targetIds.length,
      message:
        targetIds.length > 1
          ? `${targetIds.length} hedef (tüm şirketler + süper admin) güncellendi`
          : "Ayarlar kaydedildi",
    });
  } catch (error) {
    console.error("Tenant settings PATCH error:", error);
    return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });
  }
}
