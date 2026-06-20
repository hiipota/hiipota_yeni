import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getModuleMailCatalog } from "@/lib/mail-catalog";
import {
  canManageMailStudio,
  resolveEffectiveTenantForTest,
  resolveScopedTenantId,
} from "@/lib/mail-studio/auth";
import { getMailModuleDef } from "@/lib/mail-studio/registry";
import { getSampleVarsForTemplate } from "@/lib/mail-studio/sample-vars";
import { sendModuleMail } from "@/lib/mail-studio/service";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageMailStudio(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const recipient = session.user.email;
    if (!recipient) {
      return NextResponse.json({ error: "Oturumunuzda e-posta adresi bulunamadı." }, { status: 400 });
    }

    const body = await req.json();
    const { module, type, tenantId: bodyTenantId, sendViaRealSmtp } = body;

    if (!module || !getMailModuleDef(module)) {
      return NextResponse.json({ error: "Geçersiz modül" }, { status: 422 });
    }

    const catalog = getModuleMailCatalog(module);
    if (!type || !catalog.some((e) => e.type === type)) {
      return NextResponse.json({ error: "Geçersiz mail türü" }, { status: 422 });
    }

    const scope = resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    const sendTenantId = resolveEffectiveTenantForTest(session, scope.tenantId);
    const entry = catalog.find((e) => e.type === type)!;
    const sampleVars = getSampleVarsForTemplate(module, entry.variables);

    const result = await sendModuleMail(
      module,
      sendTenantId,
      type,
      recipient,
      sampleVars,
      { forceRealSend: sendViaRealSmtp === true, bypassAutomation: true }
    );

    return NextResponse.json({
      ...result,
      recipient,
      hint: sendViaRealSmtp
        ? "Gerçek SMTP ile test maili gönderildi (veya simüle edildi)."
        : "Test modu: mail loga kaydedildi, gerçek gönderim yapılmadı.",
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
