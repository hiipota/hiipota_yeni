import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { canManageLeave, isSuperAdmin, resolveScopedTenantId } from "@/lib/leave-auth";
import { sendLeaveMail, LeaveMailType } from "@/lib/leave-mail";
import { LEAVE_MAIL_TYPES } from "@/lib/mail-catalog/leave";

const SAMPLE_VARS = {
  employee_name: "Ayşe Yılmaz",
  manager_name: "Mehmet Demir",
  leave_type: "Yıllık Ücretli İzin",
  start_date: "15.07.2026",
  end_date: "22.07.2026",
  total_days: "5",
  company_name: "Örnek Şirket A.Ş.",
  approval_link: "https://ornek.sirket.com/onay",
  additional_notes: "Bu talep test amaçlı oluşturulmuştur.",
  submitter_name: "İK Uzmanı",
  cancellation_reason: "Plan değişikliği",
  rejection_reason: "Ekip yoğunluğu nedeniyle",
};

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !canManageLeave(session)) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const recipient = session.user.email;
    if (!recipient) {
      return NextResponse.json({ error: "Oturumunuzda e-posta adresi bulunamadı." }, { status: 400 });
    }

    const body = await req.json();
    const { type, tenantId: bodyTenantId, sendViaRealSmtp } = body;

    if (!type || !LEAVE_MAIL_TYPES.includes(type)) {
      return NextResponse.json({ error: "Geçersiz mail türü" }, { status: 422 });
    }

    const scope = resolveScopedTenantId(session, bodyTenantId ?? session.user.tenantId);
    if (!scope.ok) return NextResponse.json({ error: scope.error }, { status: scope.status });

    const result = await sendLeaveMail(
      scope.tenantId === "SYSTEM" ? (session.user.tenantId ?? scope.tenantId) : scope.tenantId,
      type as LeaveMailType,
      recipient,
      SAMPLE_VARS,
      { forceRealSend: sendViaRealSmtp === true }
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
