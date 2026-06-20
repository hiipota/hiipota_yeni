import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import {
  canManageMailStudio,
  isSuperAdmin,
  resolveScopedTenantId,
} from "@/lib/mail-studio/auth";
import {
  getTenantMailSettings,
  upsertTenantMailSettings,
} from "@/lib/mail-studio/service";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const url = new URL(req.url);
    const requestedTenant = url.searchParams.get("tenantId");
    const scope = isSuperAdmin(session)
      ? resolveScopedTenantId(session, requestedTenant ?? session.user.tenantId)
      : resolveScopedTenantId(session, session.user.tenantId);

    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });
    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID) {
      return NextResponse.json({
        settings: {
          enableMails: true,
          testModeActive: true,
          automationPolicy: "AUTO",
          corporateFooter: "",
          kvkkNotice: "",
        },
      });
    }

    const settings = await getTenantMailSettings(scope.tenantId);
    return NextResponse.json({ settings });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

async function saveSettings(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !canManageMailStudio(session)) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const url = new URL(req.url);
  const scope = resolveScopedTenantId(session, url.searchParams.get("tenantId") ?? session.user.tenantId);
  if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

  if (scope.tenantId === SYSTEM_MAIL_TENANT_ID) {
    return NextResponse.json({ error: "Sistem kapsamında ayar kaydedilemez." }, { status: 400 });
  }

  const body = await req.json();
  const { enableMails, testModeActive, automationPolicy, corporateFooter, kvkkNotice } = body;

  const settings = await upsertTenantMailSettings(scope.tenantId, {
    enableMails,
    testModeActive,
    automationPolicy,
    corporateFooter,
    kvkkNotice,
  });

  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  try {
    return saveSettings(req);
  } catch {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    return saveSettings(req);
  } catch {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
