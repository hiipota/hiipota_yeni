import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const templates = [
  {
    name: "Avans Talebi",
    category: "Finans",
    description: "İş harcamaları veya kişisel nakit ihtiyacı için talep oluşturun. Tutar ve gerekçe açık yazılmalıdır.",
    slaHours: 24,
    fields: [
      { name: "amount", label: "Tutar", type: "NUMBER", isRequired: true, order: 1 },
      { name: "reason", label: "Gerekçe", type: "TEXTAREA", isRequired: true, order: 2 },
      { name: "repayment_date", label: "Geri ödeme tarihi", type: "DATE", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Vize Yazısı Talebi",
    category: "İK",
    description: "Yurt dışı seyahati için gerekli şirket yazısı talebidir.",
    slaHours: 48,
    fields: [
      { name: "country", label: "Ülke", type: "TEXT", isRequired: true, order: 1 },
      { name: "travel_date", label: "Seyahat tarihi", type: "DATE", isRequired: true, order: 2 },
      { name: "purpose", label: "Amaç", type: "TEXT", isRequired: true, order: 3 }
    ]
  },
  {
    name: "E-mail Hesabı Açma",
    category: "BT",
    description: "Yeni çalışan veya departman için e-posta hesabı açılması.",
    slaHours: 8,
    fields: [
      { name: "full_name", label: "Ad Soyad", type: "TEXT", isRequired: true, order: 1 },
      { name: "department", label: "Departman", type: "TEXT", isRequired: true, order: 2 },
      { name: "email_type", label: "E-mail tipi", type: "SELECT", isRequired: true, order: 3, optionsJson: JSON.stringify(["Kişisel", "Departman", "Proje"]) }
    ]
  },
  {
    name: "E-mail Kapatma",
    category: "BT",
    description: "Ayrılan personelin mail hesabının kapatılması.",
    slaHours: 4,
    fields: [
      { name: "user_email", label: "Kullanıcı E-posta", type: "TEXT", isRequired: true, order: 1 },
      { name: "closing_date", label: "Kapanış tarihi", type: "DATE", isRequired: true, order: 2 }
    ]
  },
  {
    name: "E-mail Grubu Oluşturma",
    category: "BT",
    description: "Toplu mail grubu oluşturma talebi.",
    slaHours: 12,
    fields: [
      { name: "group_name", label: "Grup adı", type: "TEXT", isRequired: true, order: 1 },
      { name: "members", label: "Üyeler", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  },
  {
    name: "Bilgisayar Talebi",
    category: "BT",
    description: "Yeni bilgisayar ihtiyacı için.",
    slaHours: 72,
    fields: [
      { name: "type", label: "Laptop/Desktop", type: "SELECT", isRequired: true, order: 1, optionsJson: JSON.stringify(["Laptop", "Desktop"]) },
      { name: "specs", label: "Teknik ihtiyaç", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  },
  {
    name: "Yazıcı Arıza",
    category: "BT",
    description: "Yazıcı ile ilgili sorun bildirimi.",
    slaHours: 4,
    fields: [
      { name: "location", label: "Lokasyon", type: "TEXT", isRequired: true, order: 1 },
      { name: "issue_type", label: "Sorun tipi", type: "SELECT", isRequired: true, order: 2, optionsJson: JSON.stringify(["Kağıt Sıkışması", "Toner Bitti", "Bağlantı Sorunu", "Diğer"]) }
    ]
  },
  {
    name: "Şifre Sıfırlama",
    category: "BT",
    description: "Hesap erişim sorunları için.",
    slaHours: 1,
    fields: [
      { name: "system", label: "Sistem", type: "TEXT", isRequired: true, order: 1 }
    ]
  },
  {
    name: "Program Kurulumu",
    category: "BT",
    description: "Yeni yazılım kurulumu talebi.",
    slaHours: 24,
    fields: [
      { name: "software_name", label: "Yazılım Adı", type: "TEXT", isRequired: true, order: 1 },
      { name: "reason", label: "Kullanım Amacı", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  },
  {
    name: "İzin Talebi",
    category: "İK",
    description: "Yıllık veya özel izin talebi.",
    slaHours: 48,
    fields: [
      { name: "date_range", label: "Tarih aralığı", type: "TEXT", isRequired: true, order: 1 },
      { name: "leave_type", label: "Tür", type: "SELECT", isRequired: true, order: 2, optionsJson: JSON.stringify(["Yıllık İzin", "Mazeret İzni", "Hastalık İzni", "Diğer"]) }
    ]
  },
  {
    name: "Fazla Mesai Talebi",
    category: "İK",
    description: "Mesai dışı çalışma bildirimi.",
    slaHours: 24,
    fields: [
      { name: "date", label: "Tarih", type: "DATE", isRequired: true, order: 1 },
      { name: "duration", label: "Süre (Saat)", type: "NUMBER", isRequired: true, order: 2 },
      { name: "reason", label: "Gerekçe", type: "TEXTAREA", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Maaş Bordro Talebi",
    category: "İK",
    description: "Bordro belgesi talebi.",
    slaHours: 24,
    fields: [
      { name: "period", label: "Dönem (Ay/Yıl)", type: "TEXT", isRequired: true, order: 1 }
    ]
  },
  {
    name: "Kargo Gönderimi",
    category: "Ofis",
    description: "Kargo gönderim talebi.",
    slaHours: 8,
    fields: [
      { name: "recipient", label: "Alıcı", type: "TEXT", isRequired: true, order: 1 },
      { name: "address", label: "Adres", type: "TEXTAREA", isRequired: true, order: 2 },
      { name: "content", label: "İçerik", type: "TEXT", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Kargo Teslim Alma",
    category: "Ofis",
    description: "Gelen kargo bildirimi.",
    slaHours: 4,
    fields: [
      { name: "sender", label: "Gönderen", type: "TEXT", isRequired: true, order: 1 },
      { name: "tracking_no", label: "Takip No", type: "TEXT", isRequired: false, order: 2 }
    ]
  },
  {
    name: "Temizlik Talebi",
    category: "Ofis",
    description: "Ofis temizlik ihtiyacı.",
    slaHours: 2,
    fields: [
      { name: "location", label: "Lokasyon/Oda", type: "TEXT", isRequired: true, order: 1 },
      { name: "details", label: "Detaylar", type: "TEXTAREA", isRequired: false, order: 2 }
    ]
  },
  {
    name: "Ofis Malzeme Talebi",
    category: "Ofis",
    description: "Kırtasiye veya sarf malzeme.",
    slaHours: 24,
    fields: [
      { name: "items", label: "Malzemeler", type: "TEXTAREA", isRequired: true, order: 1 }
    ]
  },
  {
    name: "Toplantı Odası Rezervasyonu",
    category: "Ofis",
    description: "Toplantı odası rezervasyonu.",
    slaHours: 1,
    fields: [
      { name: "room_name", label: "Oda Adı", type: "TEXT", isRequired: true, order: 1 },
      { name: "time_range", label: "Saat Aralığı", type: "TEXT", isRequired: true, order: 2 },
      { name: "participants", label: "Katılımcı Sayısı", type: "NUMBER", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Ziyaretçi Kaydı",
    category: "Ofis",
    description: "Ofise gelecek misafir bildirimi.",
    slaHours: 4,
    fields: [
      { name: "visitor_name", label: "Misafir Adı", type: "TEXT", isRequired: true, order: 1 },
      { name: "visit_time", label: "Geliş Saati", type: "TEXT", isRequired: true, order: 2 },
      { name: "host", label: "Ağırlayacak Kişi", type: "TEXT", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Güvenlik Bildirimi",
    category: "Güvenlik",
    description: "Güvenlik ile ilgili olay bildirimi.",
    slaHours: 2,
    fields: [
      { name: "incident_type", label: "Olay Tipi", type: "TEXT", isRequired: true, order: 1 },
      { name: "details", label: "Detaylar", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  },
  {
    name: "Araç Tahsis Talebi",
    category: "Lojistik",
    description: "Şirket aracı kullanımı.",
    slaHours: 24,
    fields: [
      { name: "route", label: "Güzergah", type: "TEXT", isRequired: true, order: 1 },
      { name: "time_range", label: "Tarih/Saat Aralığı", type: "TEXT", isRequired: true, order: 2 }
    ]
  },
  {
    name: "Yakıt Talebi",
    category: "Lojistik",
    description: "Araç yakıt ihtiyacı.",
    slaHours: 4,
    fields: [
      { name: "plate", label: "Plaka", type: "TEXT", isRequired: true, order: 1 },
      { name: "amount", label: "Litre/Tutar", type: "TEXT", isRequired: true, order: 2 }
    ]
  },
  {
    name: "Fatura Onay Talebi",
    category: "Finans",
    description: "Gelen faturanın onayı.",
    slaHours: 48,
    fields: [
      { name: "vendor", label: "Tedarikçi", type: "TEXT", isRequired: true, order: 1 },
      { name: "amount", label: "Tutar", type: "NUMBER", isRequired: true, order: 2 },
      { name: "invoice_no", label: "Fatura No", type: "TEXT", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Ödeme Talebi",
    category: "Finans",
    description: "Tedarikçi ödeme talebi.",
    slaHours: 48,
    fields: [
      { name: "recipient", label: "Alıcı", type: "TEXT", isRequired: true, order: 1 },
      { name: "iban", label: "IBAN", type: "TEXT", isRequired: true, order: 2 },
      { name: "amount", label: "Tutar", type: "NUMBER", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Sözleşme İnceleme",
    category: "Hukuk",
    description: "Hukuk birimi inceleme talebi.",
    slaHours: 72,
    fields: [
      { name: "contract_type", label: "Sözleşme Tipi", type: "TEXT", isRequired: true, order: 1 },
      { name: "deadline", label: "Son Tarih", type: "DATE", isRequired: true, order: 2 }
    ]
  },
  {
    name: "İşe Alım Talebi",
    category: "İK",
    description: "Yeni personel ihtiyacı.",
    slaHours: 168,
    fields: [
      { name: "position", label: "Pozisyon", type: "TEXT", isRequired: true, order: 1 },
      { name: "department", label: "Departman", type: "TEXT", isRequired: true, order: 2 },
      { name: "reason", label: "Gerekçe", type: "TEXTAREA", isRequired: true, order: 3 }
    ]
  },
  {
    name: "Eğitim Talebi",
    category: "İK",
    description: "Personel eğitim ihtiyacı.",
    slaHours: 120,
    fields: [
      { name: "training_name", label: "Eğitim Adı", type: "TEXT", isRequired: true, order: 1 },
      { name: "provider", label: "Eğitim Kurumu", type: "TEXT", isRequired: false, order: 2 }
    ]
  },
  {
    name: "Performans Geri Bildirimi",
    category: "İK",
    description: "Çalışan değerlendirme.",
    slaHours: 48,
    fields: [
      { name: "employee", label: "Çalışan", type: "TEXT", isRequired: true, order: 1 },
      { name: "feedback", label: "Geri Bildirim", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  },
  {
    name: "VPN Erişim Talebi",
    category: "BT",
    description: "Uzaktan erişim talebi.",
    slaHours: 8,
    fields: [
      { name: "reason", label: "Gerekçe", type: "TEXT", isRequired: true, order: 1 }
    ]
  },
  {
    name: "Sunucu Erişim Talebi",
    category: "BT",
    description: "Server erişim yetkisi.",
    slaHours: 8,
    fields: [
      { name: "server_name", label: "Sunucu Adı/IP", type: "TEXT", isRequired: true, order: 1 },
      { name: "access_level", label: "Yetki Seviyesi", type: "SELECT", isRequired: true, order: 2, optionsJson: JSON.stringify(["Read Only", "Full Access", "Admin"]) }
    ]
  },
  {
    name: "Web Sitesi Güncelleme",
    category: "BT",
    description: "İçerik güncelleme talebi.",
    slaHours: 24,
    fields: [
      { name: "url", label: "Sayfa URL", type: "TEXT", isRequired: true, order: 1 },
      { name: "changes", label: "Değişiklikler", type: "TEXTAREA", isRequired: true, order: 2 }
    ]
  }
];

async function main() {
  console.log('Seeding Ticket Templates...');

  // Get all tenants
  const tenants = await prisma.tenant.findMany();

  for (const templateData of templates) {
    const { fields, ...templateBase } = templateData;

    // Create global template (tenantId: null)
    const globalTemplate = await prisma.ticketTemplate.create({
      data: {
        ...templateBase,
        tenantId: null,
        fields: {
          create: fields
        }
      }
    });

    console.log(`Created Global Template: ${globalTemplate.name}`);

    // Create for each tenant (optional, but per requirements "Company can create its own")
    // For now, global templates are enough as they are available to all.
    // The requirement says: "Super Admin -> all system, Company Admin -> only own company"
    // So global templates (tenantId: null) will be the "default" ones.
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
