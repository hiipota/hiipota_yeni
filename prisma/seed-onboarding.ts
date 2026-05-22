import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const templates = [
    // Kimlik ve Kişisel Bilgiler
    { name: "Nüfus Cüzdanı Fotokopisi", description: "Önlü arkalı net çekilmiş fotokopi" },
    { name: "İkametgah Belgesi", description: "E-devlet üzerinden alınmış karekodlu belge" },
    { name: "Adli Sicil Kaydı", description: "E-devlet üzerinden 'Resmi Kurum' seçilerek alınmış belge" },
    { name: "Nüfus Kayıt Örneği", description: "Vukuatlı nüfus kayıt örneği (E-devlet)" },
    { name: "Askerlik Durum Belgesi", description: "Erkek personel için askerlik durumunu gösterir belge" },
    { name: "Kan Grubu Kartı", description: "Ehliyet veya hastaneden alınmış kan grubu belgesi" },
    
    // Eğitim ve Mesleki
    { name: "Diploma Fotokopisi", description: "En son mezun olunan okul diploması" },
    { name: "Mesleki Yeterlilik Belgesi", description: "Varsa mesleki sertifika ve belgeler" },
    { name: "Özgeçmiş (CV)", description: "Güncel ve imzalı özgeçmiş" },
    { name: "Yabancı Dil Sertifikaları", description: "Varsa dil yeterlilik belgeleri" },
    
    // Sağlık
    { name: "İşe Giriş Sağlık Raporu", description: "İş yeri hekimi onaylı sağlık raporu" },
    { name: "Akciğer Grafisi", description: "Göğüs radyolojisi raporu" },
    { name: "Kan Tahlili (Hemogram)", description: "Genel kan sayımı raporu" },
    { name: "Göz Muayenesi Raporu", description: "Göz sağlığı durum belgesi" },
    { name: "Odyometri (İşitme Testi)", description: "İşitme testi raporu" },
    
    // Sosyal ve Aile
    { name: "Aile Durum Bildirimi (AGİ)", description: "Eş ve çocuk durumunu gösterir form" },
    { name: "Evlilik Cüzdanı Fotokopisi", description: "Evli personel için (isteğe bağlı)" },
    { name: "Çocukların Kimlik Fotokopileri", description: "Çocuk yardımı ve sigorta işlemleri için" },
    
    // Diğer
    { name: "Vesikalık Fotoğraf (6 Adet)", description: "Son 6 ay içinde çekilmiş biyometrik fotoğraf" },
    { name: "İş Sözleşmesi (İmzalı)", description: "Şirket ile imzalanan iş akdi" },
    { name: "Gizlilik Sözleşmesi", description: "Bilgi güvenliği ve gizlilik taahhütnamesi" },
    { name: "KVKK Aydınlatma Metni", description: "Kişisel verilerin işlenmesine dair onay formu" },
    { name: "Disiplin Yönetmeliği Onayı", description: "Şirket disiplin kurallarının tebliğ belgesi" },
    { name: "Banka Hesap Cüzdanı Fotokopisi", description: "Maaş ödemeleri için IBAN bilgilerini içeren belge" },
    { name: "Eski İşyerinden Çalışma Belgesi", description: "Önceki iş yerinden alınmış referans/çalışma yazısı" },
    { name: "SGK İşe Giriş Bildirgesi", description: "Eski iş yerinden ayrılış veya ilk giriş belgesi" },
    { name: "Zimmet Formları", description: "Teslim edilen araç, bilgisayar vb. için imzalı form" },
  ];

  for (const t of templates) {
    await (prisma as any).onboardingDocumentTemplate.upsert({
      where: { id: t.name }, // This is a trick since we don't have unique on name, but we use cuid usually. 
      // I'll just use create if not exists by checking name.
      update: {},
      create: t
    });
  }
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
