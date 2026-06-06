import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const DEFAULT_TEMPLATES = [
  {
    name: "İnsan Kaynakları - İşe Alım ve Onboarding Prosedürü",
    category: "İnsan Kaynakları",
    content: `<h1>İşe Alım ve Onboarding Prosedürü</h1>
<p><strong>Amaç:</strong> Şirket bünyesine katılacak yeni çalışanların işe alım ve oryantasyon süreçlerinin standartlaştırılması.</p>
<h2>1. İşe Alım Süreci</h2>
<p>İlgili departman yöneticisi tarafından iletilen personel talebi, İK direktörlüğü ve Genel Müdür onayından geçtikten sonra ilan yayınlanır.</p>
<h2>2. Oryantasyon (Onboarding) Süreci</h2>
<ul>
  <li>İlk Gün: Genel şirket kuralları, ofis turu ve ekip tanışması.</li>
  <li>İlk Hafta: Teknik kurulumlar, görev tanımlarının üzerinden geçilmesi ve buddy ataması.</li>
  <li>İlk Ay: Deneme süresi hedeflerinin belirlenmesi.</li>
</ul>`
  },
  {
    name: "Bilgi Güvenliği - Parola Güvenliği Prosedürü",
    category: "Bilgi Güvenliği",
    content: `<h1>Parola Güvenliği Prosedürü</h1>
<p><strong>Amaç:</strong> Şirket bilgi sistemlerinin yetkisiz erişimlerden korunması için güvenli parola politikalarının belirlenmesi.</p>
<h2>1. Parola Kuralları</h2>
<ul>
  <li>Parolalar en az 12 karakter uzunluğunda olmalıdır.</li>
  <li>Büyük harf, küçük harf, rakam ve özel karakter içermelidir.</li>
  <li>Ardışık sayılar veya tahmin edilebilir sözlük kelimeleri içermemelidir.</li>
</ul>
<h2>2. Güncelleme ve Değişim</h2>
<p>Parolalar her 90 günde bir değiştirilmeli ve son 5 parola tekrar kullanılmamalıdır.</p>`
  },
  {
    name: "KVKK - Veri Sahibi Başvuru Yönetimi Prosedürü",
    category: "KVKK",
    content: `<h1>Veri Sahibi Başvuru Yönetimi Prosedürü</h1>
<p><strong>Amaç:</strong> KVKK Kapsamında ilgili kişilerden gelen başvuruların yasal süreler içinde yanıtlanması.</p>
<h2>1. Başvuru Kanalları</h2>
<p>Başvurular yazılı olarak ıslak imzalı veya şirketin kayıtlı e-posta (KEP) adresine yapılabilir.</p>
<h2>2. Yanıt Süresi</h2>
<p>Gelen başvurular, niteliğine göre en geç 30 gün içinde ücretsiz olarak sonuçlandırılmalıdır.</p>`
  },
  {
    name: "İSG - Acil Durum Tahliye Prosedürü",
    category: "İSG",
    content: `<h1>Acil Durum Tahliye Prosedürü</h1>
<p><strong>Amaç:</strong> Şirket binalarında meydana gelebilecek yangın, deprem vb. afet durumlarında can kaybını önlemek.</p>
<h2>1. Acil Durum Siren Sesi</h2>
<p>Acil durum siren sesi duyulduğunda, tüm personel sakin kalarak en yakın acil çıkış yönlendirme levhalarını takip etmelidir.</p>
<h2>2. Toplanma Alanı</h2>
<p>Tahliye sonrasında, binanın ön bahçesinde bulunan "Acil Durum Toplanma Alanı"nda her departman sorumlusu yoklama almalıdır.</p>`
  }
];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    let templates = await prisma.procedureTemplate.findMany({
      orderBy: { category: "asc" }
    });

    // Seed default templates if database is empty
    if (templates.length === 0) {
      await prisma.procedureTemplate.createMany({
        data: DEFAULT_TEMPLATES
      });
      templates = await prisma.procedureTemplate.findMany({
        orderBy: { category: "asc" }
      });
    }

    return NextResponse.json(templates);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
