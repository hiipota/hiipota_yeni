import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import { canManageMailStudio, resolveScopedTenantId } from "@/lib/mail-studio/auth";
import {
  MAIL_AUTOMATION_PROFILES,
  applyMailAutomationProfile,
  MailAutomationProfileId,
} from "@/lib/mail-studio/profiles";

export async function GET() {
  return NextResponse.json({ profiles: MAIL_AUTOMATION_PROFILES });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageMailStudio(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const body = await req.json();
    const { profileId, tenantId: bodyTenantId } = body;

    const scope = resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });
    if (scope.tenantId === SYSTEM_MAIL_TENANT_ID) {
      return NextResponse.json({ error: "Profil yalnızca şirket bazında uygulanır." }, { status: 400 });
    }

    const valid = MAIL_AUTOMATION_PROFILES.some((p) => p.id === profileId);
    if (!valid) return NextResponse.json({ error: "Geçersiz profil" }, { status: 422 });

    const result = await applyMailAutomationProfile(
      scope.tenantId,
      profileId as MailAutomationProfileId
    );

    return NextResponse.json({ ok: true, ...result });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message || "Sunucu hatası" }, { status: 500 });
  }
}
