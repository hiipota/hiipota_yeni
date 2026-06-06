import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import type { SmtpSettings } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const { email, routeName, currentDuration, targetDuration, distance, startName, endName } = await req.json();

    if (!email || !routeName) {
      return NextResponse.json({ error: "E-posta ve Rota ismi gereklidir." }, { status: 400 });
    }

    // Kullanıcıyı ve şirkete (tenant) ait SMTP ayarlarını bul
    const user = await prisma.user.findFirst({
      where: { email: email },
      include: { tenant: true },
    });

    let smtpSettings: SmtpSettings | null = null;
    if (user?.tenant?.smtpSettings) {
      try {
        smtpSettings = JSON.parse(user.tenant.smtpSettings);
      } catch (e) {
        console.error("SMTP ayarları parse edilemedi:", e);
      }
    }

    const subject = `Hiipota Trafik Alarmı: ${routeName} Süresi Düştü!`;
    const htmlBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 20px; background-color: #fafafa; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
        <h2 style="color: #4f46e5; margin-bottom: 12px; font-style: italic; font-weight: 900; letter-spacing: -0.025em;">🚗 Hiipota Rota Trafik Bildirimi</h2>
        <p style="font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 20px;">
          Merhaba, kaydettiğiniz <strong>${routeName}</strong> rotası için trafik süresi belirlediğiniz eşiğe ulaştı!
        </p>
        <div style="background-color: #ffffff; padding: 20px; border-radius: 16px; border: 1px solid #e2e8f0; margin: 20px 0;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 8px 0; font-size: 13px; color: #64748b; font-weight: 700; text-transform: uppercase;">Güzergah</td>
              <td style="padding: 8px 0; font-size: 13px; color: #1e293b; text-align: right; font-weight: 800;">${startName || "Mevcut Konum"} ➔ ${endName || "Hedef"}</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-size: 13px; color: #64748b; font-weight: 700; text-transform: uppercase;">Mesafe</td>
              <td style="padding: 8px 0; font-size: 13px; color: #1e293b; text-align: right; font-weight: 800;">${distance} km</td>
            </tr>
            <tr>
              <td style="padding: 8px 0; font-size: 13px; color: #64748b; font-weight: 700; text-transform: uppercase;">Hedeflenen Eşik Süre</td>
              <td style="padding: 8px 0; font-size: 13px; color: #e11d48; text-align: right; font-weight: 800;">${targetDuration} dk ve altı</td>
            </tr>
            <tr style="border-top: 1px solid #f1f5f9;">
              <td style="padding: 12px 0 0 0; font-size: 13px; color: #64748b; font-weight: 700; text-transform: uppercase;">Güncel Süre</td>
              <td style="padding: 12px 0 0 0; font-size: 18px; color: #059669; text-align: right; font-weight: 900; font-family: monospace;">${currentDuration} dk</td>
            </tr>
          </table>
        </div>
        <p style="font-size: 11px; color: #94a3b8; font-style: italic; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
          * Bu e-posta, sistemdeki canlı trafik haritası modülü üzerinden otomatik olarak gönderilmiştir. Hareketsizlik sebebiyle otomatik çıkış yapıldığında aktif rota alarmları iptal olmaktadır.
        </p>
      </div>
    `;

    const result = await sendMail(
      email,
      subject,
      htmlBody,
      smtpSettings?.host ? smtpSettings : null
    );

    return NextResponse.json({ success: true, result });
  } catch (error: any) {
    console.error("Route alarm API error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
