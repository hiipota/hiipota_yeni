import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import {
  canManageMailStudio,
  isSuperAdmin,
  resolveScopedTenantId,
} from "@/lib/mail-studio/auth";
import { getMailModuleDef } from "@/lib/mail-studio/registry";
import { upsertTriggerRule } from "@/lib/mail-studio/trigger-service";

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageMailStudio(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const { module, type, tenantId: bodyTenantId, autoSend, delayMinutes, repeatHours } = body;

    if (!module || !type || !getMailModuleDef(module)) {
      return NextResponse.json({ error: "Geçersiz istek" }, { status: 422 });
    }

    const isSys = isSuperAdmin(session) && bodyTenantId === SYSTEM_MAIL_TENANT_ID;
    const scope = isSys
      ? { ok: true as const, tenantId: SYSTEM_MAIL_TENANT_ID }
      : resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    const rule = await upsertTriggerRule(module, scope.tenantId, type, {
      autoSend,
      delayMinutes,
      repeatHours,
    });

    return NextResponse.json({ rule });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
