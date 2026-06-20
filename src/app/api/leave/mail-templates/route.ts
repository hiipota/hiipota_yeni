import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logLeaveAction } from "@/lib/leave-audit";
import {
  canManageLeave,
  isSuperAdmin,
  resolveScopedTenantId,
} from "@/lib/leave-auth";
import {
  ensureSystemLeaveMailTemplates,
  listLeaveMailTemplatesForTenant,
} from "@/lib/mail-template-resolver";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog/leave";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const url = new URL(req.url);
    const requestedTenant = url.searchParams.get("tenantId");
    const scope = isSuperAdmin(session)
      ? resolveScopedTenantId(session, requestedTenant ?? SYSTEM_MAIL_TENANT_ID)
      : resolveScopedTenantId(session, session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    await ensureSystemLeaveMailTemplates();
    const templates = await listLeaveMailTemplatesForTenant(scope.tenantId);

    return NextResponse.json({
      templates,
      tenantId: scope.tenantId,
      isSystemScope: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageLeave(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const { type, subject, body: plainBody, bodyHtml, isActive, tenantId: bodyTenantId } = body;

    const isSys = isSuperAdmin(session) && bodyTenantId === SYSTEM_MAIL_TENANT_ID;
    const scope = isSys
      ? { ok: true as const, tenantId: SYSTEM_MAIL_TENANT_ID }
      : resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });
    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID && !isSuperAdmin(session)) {
      return NextResponse.json({ error: "Sistem şablonlarını yalnızca süper admin düzenleyebilir." }, { status: 403 });
    }

    const template = await prisma.leaveMailTemplate.upsert({
      where: { tenantId_type: { tenantId: scope.tenantId, type } },
      update: {
        subject,
        body: plainBody,
        bodyHtml: bodyHtml ?? null,
        isActive: isActive ?? true,
        isGlobal: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
      },
      create: {
        tenantId: scope.tenantId,
        type,
        subject,
        body: plainBody,
        bodyHtml: bodyHtml ?? null,
        isActive: isActive ?? true,
        isGlobal: scope.tenantId === SYSTEM_MAIL_TENANT_ID,
      },
    });

    const auditTenant =
      scope.tenantId === SYSTEM_MAIL_TENANT_ID
        ? session.user.tenantId ?? SYSTEM_MAIL_TENANT_ID
        : scope.tenantId;

    await logLeaveAction(auditTenant, session.user.id, "TEMPLATE_UPDATE", `Mail şablonu güncellendi: ${type} (${scope.tenantId})`);

    return NextResponse.json({ template });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageLeave(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const resetAll = url.searchParams.get("all") === "true";
    const requestedTenant = url.searchParams.get("tenantId");

    const scope = resolveScopedTenantId(session, requestedTenant ?? session.user.tenantId);
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID) {
      return NextResponse.json({ error: "Sistem şablonları sıfırlanamaz." }, { status: 400 });
    }

    if (resetAll) {
      await prisma.leaveMailTemplate.deleteMany({
        where: { tenantId: scope.tenantId, isGlobal: false },
      });
      return NextResponse.json({
        message: "Tüm şirket özelleştirmeleri kaldırıldı; sistem varsayılanları kullanılacak.",
      });
    }

    if (!type) return NextResponse.json({ error: "type gerekli" }, { status: 400 });

    await prisma.leaveMailTemplate.deleteMany({
      where: { tenantId: scope.tenantId, type, isGlobal: false },
    });

    return NextResponse.json({ message: "Şablon sistem varsayılanına döndürüldü." });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
