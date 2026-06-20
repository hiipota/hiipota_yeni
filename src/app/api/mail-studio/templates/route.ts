import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SYSTEM_MAIL_TENANT_ID, getModuleMailCatalog } from "@/lib/mail-catalog";
import {
  canManageMailStudio,
  isSuperAdmin,
  resolveScopedTenantId,
} from "@/lib/mail-studio/auth";
import {
  ensureSystemMailTemplates,
  listMailTemplatesForTenant,
  resetModuleTemplates,
  getTenantMailSettings,
} from "@/lib/mail-studio/service";
import {
  ensureSystemTriggerRules,
  resolveTriggerRule,
  resetTriggerRules,
} from "@/lib/mail-studio/trigger-service";
import { getMailModuleDef } from "@/lib/mail-studio/registry";

function getModule(req: NextRequest): string | null {
  return new URL(req.url).searchParams.get("module");
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const module = getModule(req);
    if (!module || !getMailModuleDef(module)) {
      return NextResponse.json({ error: "Geçersiz modül" }, { status: 422 });
    }

    const url = new URL(req.url);
    const requestedTenant = url.searchParams.get("tenantId");
    const scope = isSuperAdmin(session)
      ? resolveScopedTenantId(session, requestedTenant ?? SYSTEM_MAIL_TENANT_ID)
      : resolveScopedTenantId(session, session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    try {
      await ensureSystemMailTemplates(module);
      await ensureSystemTriggerRules(module);
    } catch (seedErr) {
      console.error("[mail-studio/templates] seed warning:", seedErr);
    }

    const templates = await listMailTemplatesForTenant(module, scope.tenantId);
    const mailSettings =
      scope.tenantId === SYSTEM_MAIL_TENANT_ID
        ? { automationPolicy: "CUSTOM" }
        : await getTenantMailSettings(scope.tenantId);

    const includeTriggers = url.searchParams.get("includeTriggers") !== "false";

    const withTriggers = includeTriggers
      ? await Promise.all(
          templates.map(async (t) => {
            try {
              const trigger = await resolveTriggerRule(
                module,
                scope.tenantId,
                t.type,
                mailSettings.automationPolicy as "AUTO" | "MANUAL" | "CUSTOM"
              );
              return { ...t, trigger };
            } catch (triggerErr) {
              console.error("[mail-studio/templates] trigger resolve:", t.type, triggerErr);
              return { ...t };
            }
          })
        )
      : templates;

    return NextResponse.json({
      module,
      templates: withTriggers,
      automationPolicy: mailSettings.automationPolicy ?? "AUTO",
      tenantId: scope.tenantId,
      isSystemScope: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
    });
  } catch (error) {
    console.error("[mail-studio/templates]", error);
    const module = getModule(req);
    if (module && getMailModuleDef(module)) {
      try {
        const templates = await listMailTemplatesForTenant(module, SYSTEM_MAIL_TENANT_ID);
        if (templates.length) {
          return NextResponse.json({
            module,
            templates,
            automationPolicy: "AUTO",
            tenantId: SYSTEM_MAIL_TENANT_ID,
            isSystemScope: true,
            degraded: true,
          });
        }
      } catch {
        /* fall through */
      }
    }
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageMailStudio(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const {
      module,
      type,
      subject,
      body: plainBody,
      bodyHtml,
      isActive,
      tenantId: bodyTenantId,
    } = body;

    if (!module || !getMailModuleDef(module)) {
      return NextResponse.json({ error: "Geçersiz modül" }, { status: 422 });
    }

    const catalogEntry = getModuleMailCatalog(module).find((e) => e.type === type);
    if (!catalogEntry) {
      return NextResponse.json({ error: "Geçersiz mail türü" }, { status: 422 });
    }

    const isSys = isSuperAdmin(session) && bodyTenantId === SYSTEM_MAIL_TENANT_ID;
    const scope = isSys
      ? { ok: true as const, tenantId: SYSTEM_MAIL_TENANT_ID }
      : resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });
    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID && !isSuperAdmin(session)) {
      return NextResponse.json(
        { error: "Sistem şablonlarını yalnızca süper admin düzenleyebilir." },
        { status: 403 }
      );
    }

    const template = await prisma.unifiedMailTemplate.upsert({
      where: {
        module_tenantId_type: { module, tenantId: scope.tenantId, type },
      },
      update: {
        subject,
        body: plainBody,
        bodyHtml: bodyHtml ?? null,
        isActive: isActive ?? true,
        isGlobal: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
      },
      create: {
        module,
        tenantId: scope.tenantId,
        type,
        subject,
        body: plainBody,
        bodyHtml: bodyHtml ?? null,
        isActive: isActive ?? true,
        isGlobal: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
      },
    });

    if (module === "leave" && scope.tenantId !== SYSTEM_MAIL_TENANT_ID) {
      await prisma.leaveMailTemplate.deleteMany({
        where: { tenantId: scope.tenantId, type },
      });
    }

    return NextResponse.json({ template });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageMailStudio(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const url = new URL(req.url);
    const module = url.searchParams.get("module");
    const type = url.searchParams.get("type");
    const resetAll = url.searchParams.get("all") === "true";
    const requestedTenant = url.searchParams.get("tenantId");

    if (!module || !getMailModuleDef(module)) {
      return NextResponse.json({ error: "Geçersiz modül" }, { status: 422 });
    }

    const scope = resolveScopedTenantId(session, requestedTenant ?? session.user.tenantId);
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID) {
      return NextResponse.json({ error: "Sistem şablonları sıfırlanamaz." }, { status: 400 });
    }

    await resetModuleTemplates(module, scope.tenantId, resetAll ? undefined : type ?? undefined);
    if (resetAll) {
      await resetTriggerRules(module, scope.tenantId);
    } else if (type) {
      await resetTriggerRules(module, scope.tenantId, type);
    }

    return NextResponse.json({
      message: resetAll
        ? "Tüm şirket özelleştirmeleri kaldırıldı."
        : "Şablon sistem varsayılanına döndürüldü.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
