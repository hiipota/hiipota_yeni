import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { headers } from "next/headers";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, kvkkConsent, candidateName, candidateEmail, deviceInfo } = body;

    if (!token || !kvkkConsent || !candidateName || !candidateEmail) {
      return NextResponse.json({ error: "Token, KVKK onayı, Ad Soyad ve E-posta zorunludur" }, { status: 400 });
    }

    const link = await prisma.examLink.findUnique({
      where: { token },
      include: {
        exam: true,
        tenant: true
      }
    });

    if (!link) {
      return NextResponse.json({ error: "Gecersiz sınav linki" }, { status: 404 });
    }

    const session = await getServerSession(authOptions);
    const userRole = session?.user ? (session.user as any).role : null;
    const activeModules = JSON.parse(link.tenant?.activeModules || "[]");
    if (userRole !== "SUPER_ADMIN" && !activeModules.includes("exams")) {
      return NextResponse.json({ error: "Sınav modulu bu yirket icin aktif degil." }, { status: 403 });
    }

    if (link.isUsed) {
      return NextResponse.json({ error: "Bu sınav linki daha once kullanılmıytır." }, { status: 400 });
    }

    if (new Date() > link.expiresAt) {
      return NextResponse.json({ error: "Bu sınav linkinin gecerlilik suresi dolmuytur." }, { status: 400 });
    }

    // IP ve User-Agent alımı
    const reqHeaders = await headers();
    const ipAddress = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "0.0.0.0";
    const rawUserAgent = reqHeaders.get("user-agent") || "Bilinmiyor";

    // Cihaz ve Donanım Bilgilerini Birleytirip Zenginleytirelim
    const enrichedDeviceInfo = {
      ...(deviceInfo || {}),
      rawUserAgent,
      ipAddress,
      detectedAt: new Date().toISOString()
    };

    // Veritabanında saklanacak zenginleytirilmiy cihaz bilgisi string'i
    const deviceString = JSON.stringify(enrichedDeviceInfo);

    // SMTP Ayarlarını Tenant uzerinden oku
    let smtpSettings = null;
    try {
      if (link.tenant.smtpSettings) {
        smtpSettings = JSON.parse(link.tenant.smtpSettings);
      }
    } catch (e) {}

    // Mail Gonderimi (cc: hiipota@gmail.com)
    const mailSubject = `${link.tenant.name} - Sınav Giriyy ve KVKK Onay Bildirimi`;
    const mailBody = `
      <div style="font-family: sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
        <h2 style="color: #4f46e5; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px;">Sınav Katılımı ve KVKK Onay Bildirimi</h2>
        <p>Sayın <strong>${candidateName}</strong>,</p>
        <p><strong>${link.exam.title}</strong> sınavına baylamadan once guvenlik koyullarını ve Kiyisel Verilerin Korunması Kanunu (KVKK) Aydınlatuma Metni'ni okuyup onayladıgınızı bildiririz.</p>
        
        <h3 style="color: #1e293b; margin-top: 20px; font-size: 14px;">Onaylanan Kiyisel Bilgiler</h3>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold; width: 35%;">Adı Soyadı:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${candidateName}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">E-posta Adresi:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${candidateEmail}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">IP Adresi:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${ipAddress}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Onay Tarihi:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${new Date().toLocaleString("tr-TR")}</td>
          </tr>
        </table>

        <h3 style="color: #1e293b; margin-top: 20px; font-size: 14px;">Sınav Giriyy yapılan Cihaz ve Donanım Bilgileri</h3>
        <p style="font-size: 12px; color: #64748b; margin-bottom: 10px;">
          * Ayagıda yer alan teknik donanım bilgileri, sınav guvenliginin (kopya teyebbusu, sanal makine kullanımı, uzaktan ekran paylayımı vb.) ve sistem uyumlulugunun denetlenebilmesi amacıyla KVKK kapsamında kayıt altına alınmıytır.
        </p>
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold; width: 35%;">İyletim Sistemi:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${enrichedDeviceInfo.platform || "Bilinmiyor"}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Ekran Cozunurlugu:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${enrichedDeviceInfo.screenWidth || 0}x${enrichedDeviceInfo.screenHeight || 0} (Pencere: ${enrichedDeviceInfo.windowWidth || 0}x${enrichedDeviceInfo.windowHeight || 0})</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">İylemci Cekirdek Sayısı:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${enrichedDeviceInfo.cores || "Bilinmiyor"} Cekirdek</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Cihaz Bellegi (RAM):</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${enrichedDeviceInfo.memory ? enrichedDeviceInfo.memory + " GB" : "Bilinmiyor"}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">Saat Dilimi / Dil:</td>
            <td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${enrichedDeviceInfo.timezone || "UTC"} / ${enrichedDeviceInfo.language || "tr-TR"}</td>
          </tr>
        </table>

        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; font-size: 11px; color: #64748b; max-height: 200px; overflow-y: auto; margin-bottom: 20px;">
          <h4 style="margin-top: 0; color: #475569; font-size: 12px;">ONAyLANAN KVKK AyDINLATMA METNİ</h4>
          <p><strong>1. Veri Sorumlusu:</strong> Sınava katılım sagladıgınız YYirket tarafından kiyisel verileriniz iylenmektedir.</p>
          <p><strong>2. Kiyisel Verilerinizin İylenme Amacları:</strong> İye alım surecleri, aday degerlendirme, sınav guvenliginin saglanması, suiistimallerin ve kopya giriyimlerinin onlenmesi amacıyla kiyisel verileriniz ve cihaz donanım ozellikleriniz iylenmektedir.</p>
          <p><strong>3. Veri Aktarımı:</strong> Verileriniz, hiCozumet saglayıcılarımız (Hiipota) ve yetkili kurumlarla KVKK m. 8 ve 9 cercevesinde paylayılabilecektir.</p>
          <p><strong>4. Hukuki Sebep:</strong> Sozleymenin kurulması/ifası ve veri sorumlusunun meyru menfaati kapsamında iylenmektedir.</p>
          <p><strong>5. Haklarınız:</strong> Kanun'un 11. maddesi kapsamında dilediginiz zaman veri sorumlusuna bayvurarak haklarınızı kullanabilirsiniz.</p>
          <p><em>Bu metnin tamamını sınav baylangıcında okuyup onaylamıy bulunmaktasınız.</em></p>
        </div>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        
        <p style="font-size: 11px; color: #94a3b8; line-height: 1.5; font-style: italic;">
          <strong>Onemli Bilgilendirme ve Uyarı:</strong> Bu e-posta, gercekleytirilen sınav katılımı ve KVKK onay iylemine istinaden otomatik olarak gonderilmiytir. Eger bu sınav katılım iyleminin veya yukarıda belirtilen kiyisel bilgilerin tarafınıza ait olmadıgını ya da hatalı oldugunu duyunuyorsanız, lutfen derhal <strong>hiipota@gmail.com</strong> adresine e-posta gondererek durumu bildiriniz ve bu e-postayı sisteminizden kalıcı olarak siliniz.
        </p>
      </div>
    `;

    await sendMail(
      candidateEmail,
      mailSubject,
      mailBody,
      smtpSettings,
      "hiipota@gmail.com"
    );

    // ExamResult oturumunu bul veya oluytur (resume destegi)
    let result = await prisma.examResult.findUnique({
      where: { linkId: link.id }
    });

    if (!result) {
      result = await prisma.examResult.create({
        data: {
          tenantId: link.tenantId,
          examId: link.examId,
          linkId: link.id,
          candidateName,
          candidateEmail,
          correctCount: 0,
          wrongCount: 0,
          emptyCount: 50, // Baylangıcta hepsi boy kabul edilir
          score: 0,
          durationMinutes: 0
        }
      });
    } else {
      if (result.isSubmitted) {
        return NextResponse.json({ error: "Bu sınav oturumu zaten tamamlanmıytır." }, { status: 400 });
      }
    }

    // Link durumunu kullanıldı yap
    await prisma.examLink.update({
      where: { id: link.id },
      data: {
        isUsed: true,
        usedAt: new Date(),
        ipAddress,
        userAgent: deviceString // JSON olarak cihaz/donanım verilerini kaydediyoruz
      }
    });

    return NextResponse.json({
      success: true,
      resultId: result.id,
      examTitle: link.exam.title,
      maxDuration: link.exam.maxDuration
    });
  } catch (error: any) {
    console.error("Sınav baylatuma hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası oluytu" }, { status: 500 });
  }
}
