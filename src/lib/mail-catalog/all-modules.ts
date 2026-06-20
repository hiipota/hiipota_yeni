import { buildApprovalFlowTemplates, buildSimpleTemplates, htmlBlock } from "@/lib/mail-catalog/builder";
import { mailButton, mailNotice, wrapMailHtml } from "@/lib/mail-catalog/html-wrap";
import { LEAVE_MAIL_CATALOG } from "@/lib/mail-catalog/leave";
import type { MailCatalogEntry } from "@/lib/mail-catalog/types";
import { KVKK_HTML } from "@/lib/mail-catalog/builder";

const APPROVAL_MODULES = [
  {
    module: "expense",
    moduleLabel: "Masraf",
    entity: "masraf talebi",
    entityShort: "Masraf talebi",
    extraVars: ["expense_category", "currency", "receipt_count", "payment_method"],
    legalNote: "Vergi Usul Kanunu ve şirket harcama politikası kapsamında belge/fiş ibrazı zorunludur. KDV ve stopaj kayıtları muhasebe tarafından kontrol edilecektir.",
    detailLine: "Tutar: {{amount}} {{currency}} · Kategori: {{expense_category}}",
  },
  {
    module: "overtime",
    moduleLabel: "Fazla Mesai",
    entity: "fazla mesai talebi",
    entityShort: "Fazla mesai talebi",
    extraVars: ["hours", "overtime_date", "overtime_type"],
    accent: "#ea580c",
    legalNote: "4857 sayılı İş Kanunu md. 41-43 kapsamında fazla çalışma ücreti ve süre sınırlarına uygunluk kontrol edilmelidir. Yıllık 270 saat sınırı aşılmamalıdır.",
    detailLine: "Tarih: {{overtime_date}} · Süre: {{hours}} saat · Tür: {{overtime_type}}",
  },
  {
    module: "assets",
    moduleLabel: "Zimmet",
    entity: "zimmet talebi",
    entityShort: "Zimmet işlemi",
    extraVars: ["asset_name", "asset_serial", "return_date"],
    legalNote: "Demirbaş ve IT envanter kayıtları ile zimmet tutanağı imzalanması zorunludur. İşten ayrılma halinde iade prosedürü uygulanır.",
    detailLine: "Varlık: {{asset_name}} · Seri: {{asset_serial}}",
  },
  {
    module: "movements",
    moduleLabel: "Personel Hareketi",
    entity: "personel hareket talebi",
    entityShort: "Hareket talebi",
    extraVars: ["from_department", "to_department", "effective_date", "movement_type"],
    legalNote: "Organizasyon değişikliği bordro, SGK bildirimi ve iş sözleşmesi ek protokolü gerektirebilir.",
    detailLine: "Tür: {{movement_type}} · {{from_department}} → {{to_department}} · Geçerlilik: {{effective_date}}",
  },
  {
    module: "fleet",
    moduleLabel: "Filo",
    entity: "araç tahsis talebi",
    entityShort: "Araç talebi",
    extraVars: ["vehicle_plate", "trip_purpose", "trip_dates"],
    legalNote: "Şirket aracı kullanımında trafik sigortası, kasko ve iş güvenliği talimatları geçerlidir.",
    detailLine: "Plaka: {{vehicle_plate}} · Amaç: {{trip_purpose}} · Tarih: {{trip_dates}}",
  },
  {
    module: "projects",
    moduleLabel: "Proje",
    entity: "proje görev/onay talebi",
    entityShort: "Proje talebi",
    extraVars: ["project_name", "task_name", "due_date"],
    detailLine: "Proje: {{project_name}} · Görev: {{task_name}} · Termin: {{due_date}}",
  },
  {
    module: "bank",
    moduleLabel: "Banka/Kart",
    entity: "kart/limit talebi",
    entityShort: "Kart talebi",
    extraVars: ["card_last4", "limit_amount", "transaction_merchant"],
    legalNote: "Kurumsal kart harcamaları şirket harcama politikası ve AML/KYC prosedürlerine tabidir.",
    detailLine: "Kart: ****{{card_last4}} · Limit/Tutar: {{limit_amount}}",
  },
  {
    module: "marketplace",
    moduleLabel: "Pazar Yeri",
    entity: "sipariş talebi",
    entityShort: "Sipariş",
    extraVars: ["order_no", "item_count", "delivery_address"],
    detailLine: "Sipariş No: {{order_no}} · Kalem: {{item_count}} · Tutar: {{amount}}",
  },
  {
    module: "tickets",
    moduleLabel: "Destek",
    entity: "destek talebi",
    entityShort: "Destek talebi",
    extraVars: ["ticket_no", "priority", "category", "assignee_name"],
    detailLine: "Talep No: {{ticket_no}} · Öncelik: {{priority}} · Kategori: {{category}}",
  },
  {
    module: "exams",
    moduleLabel: "Sınav",
    entity: "sınav kaydı",
    entityShort: "Sınav",
    extraVars: ["exam_name", "exam_date", "score", "pass_status"],
    detailLine: "Sınav: {{exam_name}} · Tarih: {{exam_date}}",
  },
  {
    module: "procedures",
    moduleLabel: "Prosedür",
    entity: "prosedür okuma/onay kaydı",
    entityShort: "Prosedür onayı",
    extraVars: ["procedure_name", "procedure_version", "deadline_date"],
    legalNote: "ISO 9001 / ISO 27001 ve şirket içi prosedür yönetimi gereği okuma onayı arşivlenmelidir.",
    detailLine: "Prosedür: {{procedure_name}} v{{procedure_version}} · Son tarih: {{deadline_date}}",
  },
  {
    module: "performance",
    moduleLabel: "Performans",
    entity: "performans değerlendirme kaydı",
    entityShort: "Performans",
    extraVars: ["review_period", "reviewer_name", "rating"],
    detailLine: "Dönem: {{review_period}} · Değerlendiren: {{reviewer_name}}",
  },
  {
    module: "performance360",
    moduleLabel: "360 Performans",
    entity: "360 değerlendirme daveti",
    entityShort: "360 değerlendirme",
    extraVars: ["review_period", "evaluatee_name", "deadline_date"],
    detailLine: "Değerlendirilecek: {{evaluatee_name}} · Dönem: {{review_period}} · Son: {{deadline_date}}",
  },
  {
    module: "training_needs",
    moduleLabel: "Eğitim",
    entity: "eğitim ihtiyaç talebi",
    entityShort: "Eğitim talebi",
    extraVars: ["training_name", "training_date", "training_provider"],
    legalNote: "6331 sayılı İSG Kanunu kapsamında zorunlu eğitimler için katılım belgesi arşivlenmelidir.",
    detailLine: "Eğitim: {{training_name}} · Tarih: {{training_date}} · Sağlayıcı: {{training_provider}}",
  },
  {
    module: "workflows",
    moduleLabel: "İş Akışı",
    entity: "iş akışı adımı",
    entityShort: "İş akışı",
    extraVars: ["workflow_name", "step_name", "step_order"],
    detailLine: "Akış: {{workflow_name}} · Adım: {{step_name}} ({{step_order}})",
  },
  {
    module: "compliance",
    moduleLabel: "Hukuki Uyum",
    entity: "uyum görevi/onay kaydı",
    entityShort: "Uyum görevi",
    extraVars: ["compliance_item", "due_date", "regulation_ref"],
    legalNote: "KVKK, İSG, Rekabet Hukuku ve şirket etik kuralları kapsamında uyum kayıtları denetlenebilir nitelikte saklanmalıdır.",
    detailLine: "Görev: {{compliance_item}} · Mevzuat: {{regulation_ref}} · Son: {{due_date}}",
  },
  {
    module: "approvals",
    moduleLabel: "Onay Merkezi",
    entity: "genel onay talebi",
    entityShort: "Onay talebi",
    extraVars: ["request_type", "request_summary"],
    detailLine: "Tür: {{request_type}} · Özet: {{request_summary}}",
  },
  {
    module: "discipline",
    moduleLabel: "Disiplin",
    entity: "disiplin süreci bildirimi",
    entityShort: "Disiplin süreci",
    extraVars: ["case_no", "hearing_date", "investigator_name"],
    legalNote: "Disiplin süreçleri 4857 sayılı İş Kanunu ve İş Yönetmeliği hükümlerine uygun yürütülmelidir. Savunma hakkı saklıdır.",
    detailLine: "Dosya No: {{case_no}} · Savunma/Duruşma: {{hearing_date}}",
    accent: "#991b1b",
  },
];

function leaveWithModule(): MailCatalogEntry[] {
  return LEAVE_MAIL_CATALOG.map((e) => ({ ...e, module: "leave" }));
}

function announcementsTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("announcements", "Duyuru", [
    {
      type: "NEW_ANNOUNCEMENT",
      label: "Yeni duyuru",
      stage: "Yayın",
      recipient: "Tüm hedef kitle / birim",
      description: "Yeni kurumsal duyuru yayınlandığında gönderilir.",
      variables: ["announcement_title", "announcement_summary", "publish_date", "author_name"],
      subject: "[Duyuru] {{announcement_title}}",
      body: `Sayın {{employee_name}},

{{company_name}} tarafından yeni bir duyuru yayınlanmıştır.

Başlık: {{announcement_title}}
Yayın: {{publish_date}}
Özet: {{announcement_summary}}

Tam metin için: {{action_link}}`,
      bodyHtml: wrapMailHtml(
        "Yeni Duyuru",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Yeni bir kurumsal duyuru yayınlanmıştır.",
          "<strong>{{announcement_title}}</strong>",
          "{{announcement_summary}}",
        ]) + mailButton("{{action_link}}", "Duyuruyu Oku") + KVKK_HTML,
        "#0891b2"
      ),
    },
    {
      type: "ANNOUNCEMENT_REMINDER",
      label: "Okunmamış duyuru hatırlatması",
      stage: "Hatırlatma",
      recipient: "Okumayan çalışanlar",
      description: "Zorunlu duyurular okunmadığında hatırlatma.",
      variables: ["announcement_title", "deadline_date"],
      subject: "[Hatırlatma] Okunması Gereken Duyuru: {{announcement_title}}",
      body: `Sayın {{employee_name}},

"{{announcement_title}}" başlıklı duyuruyu henüz okumadığınız sistem kayıtlarımızda görünmektedir.

Son okuma tarihi: {{deadline_date}}

Lütfen en kısa sürede okuyup onaylayınız: {{action_link}}`,
      bodyHtml: wrapMailHtml(
        "Duyuru Hatırlatması",
        htmlBlock([
          "Okunması gereken duyuru: <strong>{{announcement_title}}</strong>",
          "Son tarih: <strong>{{deadline_date}}</strong>",
        ]) + mailNotice("Zorunlu duyuruların okunmaması uyum kayıtlarına işlenebilir.", "warn") + mailButton("{{action_link}}", "Şimdi Oku") + KVKK_HTML,
        "#d97706"
      ),
    },
    {
      type: "URGENT_ANNOUNCEMENT",
      label: "Acil duyuru",
      stage: "Acil yayın",
      recipient: "Tüm personel",
      description: "Acil/kritik duyurular için.",
      variables: ["announcement_title", "announcement_summary"],
      subject: "[ACİL DUYURU] {{announcement_title}}",
      body: `ACİL DUYURU

{{announcement_title}}

{{announcement_summary}}

Detay: {{action_link}}

{{company_name}} Yönetimi`,
      bodyHtml: wrapMailHtml(
        "ACİL DUYURU",
        mailNotice("<strong>{{announcement_title}}</strong><br>{{announcement_summary}}", "warn") + mailButton("{{action_link}}", "Detayları Gör") + KVKK_HTML,
        "#dc2626"
      ),
    },
  ]);
}

function visitorsTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("visitors", "Ziyaretçi", [
    {
      type: "VISITOR_INVITATION",
      label: "Ziyaretçi daveti",
      stage: "Ön kayıt",
      recipient: "Ziyaretçi",
      description: "Ziyaretçiye QR/davet maili.",
      variables: ["visitor_name", "host_name", "visit_date", "visit_location", "qr_code_url"],
      subject: "{{company_name}} Ziyaret Davetiniz — {{visit_date}}",
      body: `Sayın {{visitor_name}},

{{company_name}} tesislerine {{visit_date}} tarihinde davetlisiniz.

Ev sahibi: {{host_name}}
Lokasyon: {{visit_location}}

Girişte kimlik ibrazı zorunludur. KVKK kapsamında ziyaret kaydınız güvenlik birimi tarafından işlenecektir.

QR / giriş bağlantısı: {{qr_code_url}}`,
      bodyHtml: wrapMailHtml(
        "Ziyaret Daveti",
        htmlBlock([
          "Sayın <strong>{{visitor_name}}</strong>,",
          "<strong>{{visit_date}}</strong> tarihinde <strong>{{company_name}}</strong> tesislerine davetlisiniz.",
          "Ev sahibi: <strong>{{host_name}}</strong> · Lokasyon: {{visit_location}}",
        ]) + mailNotice("Girişte resmi kimlik ibrazı zorunludur. Ziyaretçi verileriniz KVKK kapsamında işlenir.", "info") + mailButton("{{qr_code_url}}", "Giriş QR Kodu") + KVKK_HTML,
        "#6366f1"
      ),
    },
    {
      type: "HOST_VISITOR_ARRIVAL",
      label: "Ziyaretçi geldi",
      stage: "Giriş",
      recipient: "Ev sahibi (çalışan)",
      description: "Ziyaretçi giriş yaptığında ev sahibine bildirim.",
      variables: ["visitor_name", "host_name", "checkin_time", "visit_location"],
      subject: "Ziyaretçiniz Geldi: {{visitor_name}}",
      body: `Sayın {{host_name}},

Ziyaretçiniz {{visitor_name}} {{checkin_time}} saatinde {{visit_location}} giriş noktasından içeri alınmıştır.

Lütfen karşılama için resepsiyona/yerinize geçiniz.`,
      bodyHtml: wrapMailHtml(
        "Ziyaretçi Girişi",
        htmlBlock([
          "Ziyaretçiniz <strong>{{visitor_name}}</strong> giriş yaptı.",
          "Saat: <strong>{{checkin_time}}</strong> · Lokasyon: {{visit_location}}",
        ]) + KVKK_HTML,
        "#059669"
      ),
    },
    {
      type: "VISITOR_CHECKOUT",
      label: "Ziyaretçi çıkış",
      stage: "Çıkış",
      recipient: "Güvenlik / ev sahibi",
      description: "Ziyaretçi çıkış kaydı.",
      variables: ["visitor_name", "host_name", "checkout_time"],
      subject: "Ziyaretçi Çıkış: {{visitor_name}}",
      body: `{{visitor_name}} adlı ziyaretçi {{checkout_time}} saatinde tesisten ayrılmıştır.

Ev sahibi: {{host_name}}`,
      bodyHtml: wrapMailHtml("Ziyaretçi Çıkışı", htmlBlock(["<strong>{{visitor_name}}</strong> {{checkout_time}} saatinde ayrıldı."]) + KVKK_HTML, "#64748b"),
    },
  ]);
}

function surveysTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("surveys", "Anket", [
    {
      type: "SURVEY_INVITATION",
      label: "Anket daveti",
      stage: "Yayın",
      recipient: "Katılımcı",
      description: "Çalışan memnuniyeti anketi daveti.",
      variables: ["survey_title", "deadline_date", "estimated_minutes"],
      subject: "Görüşünüz Bizim İçin Değerli — {{survey_title}}",
      body: `Sayın {{employee_name}},

{{company_name}} çalışan memnuniyeti kapsamında "{{survey_title}}" anketine davetlisiniz.

Tahmini süre: {{estimated_minutes}} dakika
Son katılım: {{deadline_date}}

Anket anonim veya kimlikli olarak yapılandırılmıştır; yanıtlarınız KVKK kapsamında yalnızca analiz amacıyla işlenir.

Katılım: {{action_link}}`,
      bodyHtml: wrapMailHtml(
        "Anket Daveti",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "<strong>{{survey_title}}</strong> anketine katılımınızı rica ederiz.",
          "Süre: ~{{estimated_minutes}} dk · Son: <strong>{{deadline_date}}</strong>",
        ]) + mailNotice("Yanıtlarınız KVKK kapsamında gizlilik ilkelerine uygun işlenir.", "info") + mailButton("{{action_link}}", "Ankete Başla") + KVKK_HTML,
        "#8b5cf6"
      ),
    },
    {
      type: "SURVEY_REMINDER",
      label: "Anket hatırlatması",
      stage: "Hatırlatma",
      recipient: "Katılmayan",
      description: "Anket son tarihine yakın hatırlatma.",
      variables: ["survey_title", "deadline_date"],
      subject: "Hatırlatma: {{survey_title}} — Son {{deadline_date}}",
      body: `Sayın {{employee_name}},

"{{survey_title}}" anketine henüz katılmadınız. Son tarih: {{deadline_date}}

{{action_link}}`,
      bodyHtml: wrapMailHtml("Anket Hatırlatması", htmlBlock(["Son katılım: <strong>{{deadline_date}}</strong>"]) + mailButton("{{action_link}}", "Ankete Katıl") + KVKK_HTML, "#d97706"),
    },
  ]);
}

function crmTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("crm", "CRM", [
    {
      type: "CRM_FOLLOWUP",
      label: "Takip hatırlatması",
      stage: "Satış",
      recipient: "Satış temsilcisi",
      description: "Müşteri takip hatırlatması.",
      variables: ["customer_name", "contact_person", "followup_date", "deal_value"],
      subject: "CRM Takip: {{customer_name}} — {{followup_date}}",
      body: `Sayın {{employee_name}},

{{customer_name}} ({{contact_person}}) için planlanan takip tarihi: {{followup_date}}

Potansiyel değer: {{deal_value}}

Detay: {{action_link}}`,
      bodyHtml: wrapMailHtml("CRM Takip", htmlBlock(["Müşteri: <strong>{{customer_name}}</strong>", "Takip: <strong>{{followup_date}}</strong>"]) + mailButton("{{action_link}}", "Kaydı Aç") + KVKK_HTML, "#0284c7"),
    },
    {
      type: "CRM_QUOTE_SENT",
      label: "Teklif gönderildi",
      stage: "Teklif",
      recipient: "Müşteri",
      description: "Teklif müşteriye iletildi bildirimi (iç kayıt).",
      variables: ["customer_name", "quote_no", "quote_amount", "valid_until"],
      subject: "Teklif {{quote_no}} — {{company_name}}",
      body: `Sayın {{contact_person}},

{{quote_no}} numaralı teklifimiz {{quote_amount}} tutarında hazırlanmış olup {{valid_until}} tarihine kadar geçerlidir.

{{action_link}}`,
      bodyHtml: wrapMailHtml("Teklif", htmlBlock(["Teklif No: <strong>{{quote_no}}</strong>", "Tutar: <strong>{{quote_amount}}</strong>", "Geçerlilik: {{valid_until}}"]) + mailButton("{{action_link}}", "Teklifi Görüntüle") + KVKK_HTML, "#0284c7"),
    },
    {
      type: "CRM_APPOINTMENT",
      label: "Randevu onayı",
      stage: "Randevu",
      recipient: "Müşteri / temsilci",
      description: "Randevu oluşturma/güncelleme.",
      variables: ["appointment_date", "appointment_location", "customer_name"],
      subject: "Randevu Onayı — {{appointment_date}}",
      body: `Randevunuz onaylanmıştır.

Müşteri: {{customer_name}}
Tarih/Saat: {{appointment_date}}
Lokasyon: {{appointment_location}}`,
      bodyHtml: wrapMailHtml("Randevu Onayı", htmlBlock(["Tarih: <strong>{{appointment_date}}</strong>", "Lokasyon: {{appointment_location}}"]) + KVKK_HTML, "#0284c7"),
    },
  ]);
}

function employeesTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("employees", "Personel", [
    {
      type: "PROFILE_UPDATED",
      label: "Profil güncellendi",
      stage: "Kayıt",
      recipient: "Çalışan / İK",
      description: "Personel bilgi değişikliği bildirimi.",
      variables: ["changed_fields", "changed_by"],
      subject: "Personel Kaydı Güncellendi — {{employee_name}}",
      body: `Sayın ilgili,

{{employee_name}} personel kaydında güncelleme yapılmıştır.

Değişen alanlar: {{changed_fields}}
İşlemi yapan: {{changed_by}}

SGK ve bordro etkisi varsa İK birimi kontrol edecektir.`,
      bodyHtml: wrapMailHtml("Kayıt Güncellendi", htmlBlock(["Personel: <strong>{{employee_name}}</strong>", "Değişiklik: {{changed_fields}}"]) + mailNotice("Kişisel veri değişiklikleri KVKK aydınlatma yükümlülükleri kapsamında işlenmiştir.", "info") + KVKK_HTML, "#2563eb"),
    },
    {
      type: "DOCUMENT_EXPIRY",
      label: "Belge süresi doluyor",
      stage: "Evrak",
      recipient: "Çalışan + İK",
      description: "Süresi dolacak personel belgesi hatırlatması.",
      variables: ["document_name", "expiry_date"],
      subject: "Belge Yenileme Hatırlatması: {{document_name}}",
      body: `Sayın {{employee_name}},

"{{document_name}}" belgenizin geçerlilik süresi {{expiry_date}} tarihinde sona erecektir.

Lütfen yenileme için İK ile iletişime geçiniz.`,
      bodyHtml: wrapMailHtml("Belge Hatırlatması", htmlBlock(["Belge: <strong>{{document_name}}</strong>", "Son: <strong>{{expiry_date}}</strong>"]) + KVKK_HTML, "#d97706"),
    },
    {
      type: "CONTRACT_RENEWAL",
      label: "Sözleşme yenileme",
      stage: "İK",
      recipient: "Çalışan",
      description: "İş sözleşmesi yenileme bildirimi.",
      variables: ["contract_end_date", "renewal_terms"],
      subject: "İş Sözleşmesi Yenileme — {{employee_name}}",
      body: `Sayın {{employee_name}},

{{contract_end_date}} tarihinde sona erecek iş sözleşmenizin yenileme süreci başlatılmıştır.

{{renewal_terms}}

4857 sayılı İş Kanunu kapsamında yazılı bildirim yapılmaktadır.`,
      bodyHtml: wrapMailHtml("Sözleşme Yenileme", htmlBlock(["Sözleşme bitiş: <strong>{{contract_end_date}}</strong>", "{{renewal_terms}}"]) + mailNotice("İş Kanunu md. 17/21 kapsamında bildirim sürelerine dikkat ediniz.", "warn") + KVKK_HTML, "#2563eb"),
    },
    {
      type: "CAPACITY_WARNING",
      label: "Personel kapasite uyarısı",
      stage: "Lisans",
      recipient: "Şirket yöneticisi",
      description: "Personel doluluk oranı uyarı limitine ulaştığında.",
      variables: ["current_count", "max_capacity", "usage_percent", "warning_limit"],
      subject: "Personel Kapasite Uyarısı — %{{usage_percent}} Doluluk",
      body: `Sayın ilgili,

{{company_name}} şirketi için personel doluluk oranı belirlenen uyarı limitine ulaşmıştır veya aşılmıştır.

Mevcut personel: {{current_count}}
Maksimum kapasite: {{max_capacity}}
Doluluk oranı: %{{usage_percent}}
Uyarı limiti: %{{warning_limit}}

Yeni personel ekleyebilmek için lisans limitlerinizi artırmanız gerekebilir.`,
      bodyHtml: wrapMailHtml(
        "Kapasite Uyarısı",
        htmlBlock([
          "<strong>{{company_name}}</strong> için personel doluluk oranı uyarı limitine ulaştı.",
          "Mevcut: <strong>{{current_count}}</strong> · Kapasite: <strong>{{max_capacity}}</strong>",
          "Doluluk: <strong>%{{usage_percent}}</strong> · Limit: <strong>%{{warning_limit}}</strong>",
        ]) + mailNotice("Lisans limitlerinizi kontrol edin ve gerekirse Sistem Yöneticinizle iletişime geçin.", "warn") + KVKK_HTML,
        "#e11d48"
      ),
    },
  ]);
}

function onboardingTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("onboarding", "Onboarding", [
    {
      type: "MISSING_DOCUMENT",
      label: "Eksik evrak",
      stage: "Evrak takibi",
      recipient: "Çalışan / aday",
      description: "Eksik işe giriş evrakı hatırlatması.",
      variables: ["document_list", "deadline_date"],
      subject: "Eksik İşe Giriş Evrakları — {{employee_name}}",
      body: `Sayın {{employee_name}},

İşe giriş sürecinizde aşağıdaki evraklar eksiktir:

{{document_list}}

Son teslim: {{deadline_date}}

Eksik evrak SGK bildirimi ve bordro işlemlerini geciktirebilir.`,
      bodyHtml: wrapMailHtml("Eksik Evrak", htmlBlock(["Eksik belgeler:", "{{document_list}}", "Son teslim: <strong>{{deadline_date}}</strong>"]) + mailNotice("4857 ve SGK mevzuatı gereği işe giriş evrakları tamamlanmalıdır.", "warn") + KVKK_HTML, "#059669"),
    },
    {
      type: "ONBOARDING_WELCOME",
      label: "Hoş geldiniz (evrak)",
      stage: "İşe giriş",
      recipient: "Yeni çalışan",
      description: "İşe giriş evrak paketi bilgilendirmesi.",
      variables: ["start_date", "hr_contact"],
      subject: "{{company_name}} Ailesine Hoş Geldiniz!",
      body: `Sayın {{employee_name}},

{{start_date}} tarihinde {{company_name}} bünyesinde göreve başlayacaksınız.

İK iletişim: {{hr_contact}}
Evrak portalı: {{portal_url}}

İş sözleşmesi, KVKK aydınlatma metni ve İSG talimatlarını evrak paketinden inceleyiniz.`,
      bodyHtml: wrapMailHtml("Hoş Geldiniz", htmlBlock(["İşe giriş: <strong>{{start_date}}</strong>", "İK: {{hr_contact}}"]) + mailButton("{{portal_url}}", "Evrak Portalı") + KVKK_HTML, "#059669"),
    },
  ]);
}

function authTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("auth", "Hesap", [
    {
      type: "PASSWORD_RESET",
      label: "Şifre sıfırlama",
      stage: "Güvenlik",
      recipient: "Kullanıcı",
      description: "Şifre sıfırlama bağlantısı.",
      variables: ["reset_link", "expiry_minutes"],
      subject: "{{company_name}} — Şifre Sıfırlama Talebi",
      body: `Sayın {{employee_name}},

Hesabınız için şifre sıfırlama talebi alınmıştır.

Bağlantı {{expiry_minutes}} dakika geçerlidir:
{{reset_link}}

Bu talebi siz yapmadıysanız İK/Güvenlik birimine derhal bildiriniz.`,
      bodyHtml: wrapMailHtml("Şifre Sıfırlama", htmlBlock(["Talep alındı. Bağlantı <strong>{{expiry_minutes}}</strong> dk geçerlidir."]) + mailButton("{{reset_link}}", "Şifremi Sıfırla") + mailNotice("Talebi siz yapmadıysanız bu maili dikkate almayın ve güvenlik birimine bildirin.", "warn") + KVKK_HTML, "#334155"),
    },
    {
      type: "WELCOME_ACCOUNT",
      label: "Hesap oluşturuldu",
      stage: "İlk giriş",
      recipient: "Yeni kullanıcı",
      description: "Portal hesabı açıldığında.",
      variables: ["username", "temporary_password", "login_url"],
      subject: "{{company_name}} Portal Hesabınız",
      body: `Sayın {{employee_name}},

{{company_name}} İK portal hesabınız oluşturulmuştur.

Giriş: {{login_url}}
Kullanıcı adı: {{username}}

İlk girişte şifrenizi değiştirmeniz zorunludur.`,
      bodyHtml: wrapMailHtml("Portal Hesabı", htmlBlock(["Giriş: {{login_url}}", "Kullanıcı: <strong>{{username}}</strong>"]) + mailNotice("Geçici şifreyi kimseyle paylaşmayın. 2FA etkinleştirmeniz önerilir.", "warn") + KVKK_HTML, "#334155"),
    },
    {
      type: "TWO_FACTOR_CODE",
      label: "2FA doğrulama kodu",
      stage: "Güvenlik",
      recipient: "Kullanıcı",
      description: "İki faktörlü doğrulama kodu.",
      variables: ["otp_code", "expiry_minutes"],
      subject: "{{company_name}} — Doğrulama Kodunuz",
      body: `Doğrulama kodunuz: {{otp_code}}

Kod {{expiry_minutes}} dakika geçerlidir. Kimseyle paylaşmayınız.`,
      bodyHtml: wrapMailHtml("Doğrulama Kodu", `<p style="font-size:28px;font-weight:bold;text-align:center;letter-spacing:4px;">{{otp_code}}</p><p style="text-align:center;color:#64748b;">Geçerlilik: {{expiry_minutes}} dk</p>` + KVKK_HTML, "#334155"),
    },
    {
      type: "ACCOUNT_LOCKED",
      label: "Hesap kilitlendi",
      stage: "Güvenlik",
      recipient: "Kullanıcı",
      description: "Başarısız giriş denemeleri sonrası kilit.",
      variables: ["unlock_link", "lock_reason"],
      subject: "Hesap Güvenlik Kilidi — {{company_name}}",
      body: `Sayın {{employee_name}},

Hesabınız güvenlik nedeniyle kilitlenmiştir.

Neden: {{lock_reason}}

Kilidi açmak için: {{unlock_link}} veya İK ile iletişime geçin.`,
      bodyHtml: wrapMailHtml("Hesap Kilitlendi", mailNotice("{{lock_reason}}", "warn") + mailButton("{{unlock_link}}", "Kilidi Aç") + KVKK_HTML, "#dc2626"),
    },
  ]);
}

function meetingsTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("meetings", "Toplantı", [
    {
      type: "MEETING_INVITE",
      label: "Toplantı daveti",
      stage: "Planlama",
      recipient: "Katılımcılar",
      description: "Toplantı davet maili.",
      variables: ["meeting_title", "meeting_date", "meeting_location", "organizer_name"],
      subject: "Toplantı Daveti: {{meeting_title}} — {{meeting_date}}",
      body: `Sayın {{employee_name}},

{{organizer_name}} tarafından düzenlenen toplantıya davetlisiniz.

Konu: {{meeting_title}}
Tarih/Saat: {{meeting_date}}
Lokasyon/Link: {{meeting_location}}

{{action_link}}`,
      bodyHtml: wrapMailHtml("Toplantı Daveti", htmlBlock(["<strong>{{meeting_title}}</strong>", "Tarih: <strong>{{meeting_date}}</strong>", "{{meeting_location}}"]) + mailButton("{{action_link}}", "Takvime Ekle / Katıl") + KVKK_HTML, "#0369a1"),
    },
    {
      type: "MEETING_CANCELLED",
      label: "Toplantı iptal",
      stage: "İptal",
      recipient: "Katılımcılar",
      description: "Toplantı iptal bildirimi.",
      variables: ["meeting_title", "meeting_date", "cancellation_reason"],
      subject: "İPTAL: {{meeting_title}} — {{meeting_date}}",
      body: `{{meeting_title}} toplantısı iptal edilmiştir.

Planlanan: {{meeting_date}}
Gerekçe: {{cancellation_reason}}`,
      bodyHtml: wrapMailHtml("Toplantı İptal", mailNotice("<strong>{{meeting_title}}</strong> iptal edildi.<br>{{cancellation_reason}}", "warn") + KVKK_HTML, "#64748b"),
    },
    {
      type: "MEETING_MINUTES",
      label: "Toplantı tutanağı",
      stage: "Sonrası",
      recipient: "Katılımcılar",
      description: "Toplantı özeti/tutanağı paylaşımı.",
      variables: ["meeting_title", "minutes_summary", "action_items"],
      subject: "Toplantı Tutanağı: {{meeting_title}}",
      body: `Toplantı özeti:

{{minutes_summary}}

Aksiyon maddeleri:
{{action_items}}`,
      bodyHtml: wrapMailHtml("Toplantı Tutanağı", htmlBlock(["{{minutes_summary}}", "<strong>Aksiyonlar:</strong>", "{{action_items}}"]) + KVKK_HTML, "#0369a1"),
    },
  ]);
}

function examsKvkkTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("exams", "Sınav", [
    {
      type: "EXAM_KVKK_CONSENT",
      label: "Sınav KVKK onay bildirimi",
      stage: "KVKK",
      recipient: "Aday",
      description: "Sınav başlangıcında KVKK onayı, cihaz bilgisi ve aydınlatma metni kaydı.",
      variables: [
        "exam_name",
        "candidate_name",
        "candidate_email",
        "consent_date",
        "ip_address",
        "kvkk_consent_body",
      ],
      subject: "{{company_name}} — Sınav Girişi ve KVKK Onay Bildirimi",
      body: `Sayın {{candidate_name}},

{{exam_name}} sınavına başlamadan önce KVKK aydınlatma metnini onayladınız.

Onay tarihi: {{consent_date}}
IP: {{ip_address}}
E-posta: {{candidate_email}}

Bu e-posta yasal kayıt amacıyla gönderilmiştir. Sorularınız için hiipota@gmail.com`,
      bodyHtml: wrapMailHtml("Sınav Katılımı ve KVKK Onay", "{{kvkk_consent_body}}" + KVKK_HTML, "#4f46e5"),
    },
  ]);
}

function cmaTemplates(): MailCatalogEntry[] {
  return buildSimpleTemplates("cma", "CMA", [
    {
      type: "CMA_SURVEY_INVITE",
      label: "CMA anket daveti",
      stage: "Davet",
      recipient: "Katılımcı",
      description: "CMA anket modülü davet maili.",
      variables: ["survey_title", "deadline_date"],
      subject: "CMA Anketi: {{survey_title}}",
      body: `Sayın {{employee_name}},

CMA kapsamında "{{survey_title}}" anketine katılımınız beklenmektedir.

Son tarih: {{deadline_date}}
{{action_link}}`,
      bodyHtml: wrapMailHtml("CMA Anketi", htmlBlock(["<strong>{{survey_title}}</strong>", "Son: {{deadline_date}}"]) + mailButton("{{action_link}}", "Ankete Git") + KVKK_HTML, "#ca8a04"),
    },
  ]);
}

const approvalCatalog = APPROVAL_MODULES.flatMap((spec) => buildApprovalFlowTemplates(spec));

export const ALL_MODULE_MAIL_CATALOG: MailCatalogEntry[] = [
  ...leaveWithModule(),
  ...approvalCatalog,
  ...announcementsTemplates(),
  ...visitorsTemplates(),
  ...surveysTemplates(),
  ...crmTemplates(),
  ...employeesTemplates(),
  ...onboardingTemplates(),
  ...authTemplates(),
  ...meetingsTemplates(),
  ...examsKvkkTemplates(),
  ...cmaTemplates(),
];

export function getModuleMailCatalog(module: string): MailCatalogEntry[] {
  return ALL_MODULE_MAIL_CATALOG.filter((e) => e.module === module);
}

export function getMailCatalogEntry(module: string, type: string): MailCatalogEntry | undefined {
  return ALL_MODULE_MAIL_CATALOG.find((e) => e.module === module && e.type === type);
}

export function getAllMailModules(): string[] {
  return [...new Set(ALL_MODULE_MAIL_CATALOG.map((e) => e.module))];
}
