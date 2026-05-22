// @ts-nocheck
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding visitor data with corporate standards...");
  try {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
      console.error("No tenant found!");
      return;
    }

    const tenantId = tenant.id;

    // 1. Ziyaretçi Mail Şablonları (Kurumsal Dil)
    const templates = [
      {
        type: "WELCOME",
        subject: "Kurumumuza Hoş Geldiniz | Ziyaret Bilgilendirmesi",
        body: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #4f46e5;">Hoş Geldiniz, Sayın {{visitor_name}}</h2>
            <p>Şirketimize yapmış olduğunuz ziyareti onayladık. Sizi ağırlamaktan memnuniyet duyuyoruz.</p>
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Ev Sahibi:</strong> {{host_name}}</p>
              <p><strong>Giriş Saati:</strong> {{check_in_time}}</p>
              <p><strong>Departman:</strong> {{department}}</p>
            </div>
            <p>Ziyaretiniz süresince ihtiyacınız olabilecek misafir internet bilgileri aşağıdadır:</p>
            <p><strong>SSID:</strong> Corporate_Guest<br><strong>Şifre:</strong> {{wifi_code}}</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #94a3b8;">Bu bir otomatik bilgilendirme mesajıdır. Çıkış yaparken resepsiyona uğramayı unutmayınız.</p>
          </div>
        `
      },
      {
        type: "APPOINTMENT_REMINDER",
        subject: "Randevu Hatırlatması | {{company_name}}",
        body: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #4f46e5;">Yarın Sizi Bekliyoruz</h2>
            <p>Sayın {{visitor_name}}, yarın saat {{planned_time}} için planlanan randevunuzu hatırlatmak isteriz.</p>
            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
               <p><strong>Konum:</strong> Merkez Ofis, Teknopark Kat:2</p>
               <p><strong>Görüşülecek Kişi:</strong> {{host_name}}</p>
            </div>
            <p>Hızlı giriş yapmak için resepsiyonda bu e-postayı veya aşağıdaki kodu gösterebilirsiniz.</p>
            <p style="text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 5px;">QR: {{appointment_code}}</p>
            <p>Görüşmek dileğiyle.</p>
          </div>
        `
      },
      {
        type: "BLACKLIST_ALERT",
        subject: "GÜVENLİK UYARISI: Yasaklı Ziyaretçi Giriş Girişimi",
        body: `
          <div style="font-family: sans-serif; color: #991b1b;">
            <h2>KRİTİK GÜVENLİK UYARISI</h2>
            <p>Kara listede bulunan <strong>{{visitor_name}}</strong> isimli şahıs, resepsiyondan giriş yapmaya çalışmıştır.</p>
            <p><strong>Neden:</strong> {{blacklist_reason}}</p>
            <p>Güvenlik ekiplerinin ve ilgili departman müdürünün bilgisine sunulur.</p>
          </div>
        `
      }
    ];

    for (const t of templates) {
      await prisma.visitorMailTemplate.upsert({
        where: { tenantId_type: { tenantId, type: t.type } },
        update: t,
        create: { ...t, tenantId }
      });
    }

    // 2. Kara Liste Örneği (Zaten varsa güncelle)
    await prisma.visitorBlacklist.upsert({
      where: { id: "test-blacklist-1" },
      update: { fullName: "Engelli Ziyaretçi 1", reason: "Güvenlik İhlali" },
      create: {
        id: "test-blacklist-1",
        tenantId,
        fullName: "Engelli Ziyaretçi 1",
        reason: "Güvenlik İhlali",
        idNumber: "11111111111"
      }
    });

    // 3. Test Ziyaretçileri (Melis Yılmaz dahil)
    const host = await prisma.employee.findFirst({ where: { tenantId } });
    const hostId = host?.id || "";

    // Mevcut test verilerini temizleyip tazeleyelim (opsiyonel ama Melis Yılmaz'ın tek olması için)
    await prisma.visitor.deleteMany({ where: { fullName: "Melis Yılmaz" } });

    await prisma.visitor.create({
      data: {
        tenantId,
        fullName: "Melis Yılmaz",
        company: "Teknopark A.Ş.",
        purpose: "MEETING",
        status: "INSIDE",
        checkIn: new Date(),
        kvkkAccepted: true,
        visitorCount: 1,
        hostIdsJson: JSON.stringify([hostId]),
        targetDepartment: "Yazılım Geliştirme"
      }
    });

    console.log("Corporate seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding data:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
