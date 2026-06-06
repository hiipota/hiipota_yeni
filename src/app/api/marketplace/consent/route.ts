/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logMarketplaceAction } from "@/lib/marketplace";
import { sendMail } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const consent = await prisma.marketplaceConsent.findUnique({
      where: { userId: session.user.id }
    });

    return NextResponse.json({ accepted: !!consent, acceptedAt: consent?.acceptedAt || null });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const ip = req.headers.get("x-forwarded-for") || "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "";

    const consent = await prisma.marketplaceConsent.upsert({
      where: { userId: session.user.id },
      update: {
        acceptedAt: new Date(),
        ipAddress: ip,
        userAgent
      },
      create: {
        userId: session.user.id,
        ipAddress: ip,
        userAgent
      }
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "ACCEPT_CONSENT", { ip, userAgent });

    // Send Acceptance Email as requested:
    // "ilan yayımlama koşullarını kabul eden kişiye mail gitsin. Bu metnin kabul ettiniz diye aynen yazssın. cc hiipota@gmail.com olsun."
    if (session.user.email) {
      try {
        const tenant = await prisma.tenant.findUnique({
          where: { id: session.user.tenantId },
          select: { smtpSettings: true, name: true }
        });
        
        let smtpSettings = null;
        try {
          smtpSettings = JSON.parse(tenant?.smtpSettings || "{}");
        } catch(e) {}

        const contractText = `
          <h2>Pazar Yeri Sepeti Kullanım Sözleşmesi ve KVKK Onayı</h2>
          <p>Aşağıdaki kullanım sözleşmesini ve KVKK metnini okuyup kabul ettiniz:</p>
          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:20px; font-family:'Segoe UI',Arial,sans-serif; font-size:13px; color:#334155; line-height:1.6;">
            <p><strong>Bu platform şirket çalışanları arasında ürün, hizmet ve ilan paylaşımı amacıyla sunulmaktadır.</strong></p>
            <p>Platform üzerinde yayınlanan tüm ilanların içeriği, doğruluğu, fiyat bilgisi, kalite durumu, teslim süreci ve hukuki sorumluluğu tamamen ilan sahibine aittir.</p>
            <p><strong>Şirket yönetimi, platform sağlayıcısı, süper admin, şirket adminleri ve modül sorumluları:</strong></p>
            <ul>
              <li>Ürün veya hizmet kalitesinden sorumlu değildir.</li>
              <li>Kullanıcılar arasındaki anlaşmalara taraf değildir.</li>
              <li>Ödeme süreçlerinden sorumlu değildir.</li>
              <li>Teslimat süreçlerinden sorumlu değildir.</li>
            </ul>
            <p>Platform içerisindeki tüm yazışmalar güvenlik, denetim ve hukuki süreçler kapsamında kayıt altına alınmaktadır.</p>
            <p><strong>Kullanıcılar platform üzerinde:</strong></p>
            <ul>
              <li>Hakaret, küfür veya kırıcı ifadeler kullanamaz.</li>
              <li>Dolandırıcılık veya yanıltıcı bilgi paylaşımı yapamaz.</li>
              <li>Yasa dışı veya yasaklı ürün satışı yapamaz.</li>
              <li>Sahte ilan veya telif hakkı ihlali yapamaz.</li>
            </ul>
            <p>Şirket yönetimi gerekli gördüğü ilanı veya kullanıcı ilan yetkilerini kaldırma/kısıtlama hakkına sahiptir.</p>
            <p>Kullanıcı platformu kullanarak bu şartları kabul etmiş sayılır.</p>
          </div>
          <p style="color:#64748b; font-size:11px; margin-top:20px; font-style:italic;">
            * Bu sözleşme onay kaydı ${new Date().toLocaleString("tr-TR")} tarihinde ${ip} IP adresi üzerinden yapılmıştır.
          </p>
        `;

        await sendMail(
          session.user.email,
          "Pazar Yeri Sepeti — Kullanım Sözleşmesi ve KVKK Onayı",
          contractText,
          smtpSettings?.host ? smtpSettings : null,
          "hiipota@gmail.com" // CC as requested!
        );
      } catch (mailError) {
        console.error("[MARKETPLACE_CONSENT_MAIL_ERROR]", mailError);
      }
    }

    return NextResponse.json({ success: true, accepted: true });
  } catch (error: any) {
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}