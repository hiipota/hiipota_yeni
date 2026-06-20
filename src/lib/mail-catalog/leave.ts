import { mailButton, mailNotice, wrapMailHtml } from "./html-wrap";

export type MailCatalogEntry = {
  type: string;
  label: string;
  stage: string;
  recipient: string;
  description: string;
  variables: string[];
  subject: string;
  body: string;
  bodyHtml: string;
};

const V = {
  common: [
    "employee_name",
    "manager_name",
    "leave_type",
    "start_date",
    "end_date",
    "total_days",
    "company_name",
    "additional_notes",
    "submitter_name",
    "cancellation_reason",
    "rejection_reason",
    "approval_link",
  ],
};

function htmlBlock(lines: string[]): string {
  return lines.map((l) => `<p style="margin:0 0 16px;">${l}</p>`).join("");
}

export const LEAVE_MAIL_CATALOG: MailCatalogEntry[] = [
  {
    type: "REQUEST_SUBMITTED",
    label: "Yeni izin talebi (onaylayıcı)",
    stage: "Talep oluşturuldu",
    recipient: "1. onaylayıcı (yönetici)",
    description: "Çalışan veya vekili izin talebi oluşturduğunda yöneticiye gider.",
    variables: [...V.common],
    subject: "Onayınızı Bekleyen İzin Talebi: {{employee_name}}",
    body: `Sayın {{manager_name}},

{{employee_name}} adlı personel {{start_date}} – {{end_date}} tarihleri arasında toplam {{total_days}} iş günü sürecek bir izin talebi oluşturmuştur.

İzin türü: {{leave_type}}
{{additional_notes}}

Onaylamak veya reddetmek için bağlantı:
{{approval_link}}

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "Onay Bekleyen İzin Talebi",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "<strong>{{employee_name}}</strong> adlı personel <strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> tarihleri arasında toplam <strong>{{total_days}}</strong> iş günü izin talep etmiştir.",
        "İzin türü: <strong>{{leave_type}}</strong>",
        "{{additional_notes}}",
      ]) +
        mailButton("{{approval_link}}", "Talebi İncele ve Onayla") +
        `<p style="color:#64748b;font-size:13px;">{{company_name}} İnsan Kaynakları</p>`
    ),
  },
  {
    type: "EMPLOYEE_REQUEST_CREATED",
    label: "Adınıza oluşturulan talep",
    stage: "Proxy / vekalet talebi",
    recipient: "İzin sahibi (çalışan)",
    description: "Başkası adına izin girildiğinde çalışana bilgilendirme.",
    variables: [...V.common],
    subject: "Adınıza İzin Talebi Oluşturuldu",
    body: `Merhaba {{employee_name}},

{{start_date}} – {{end_date}} tarihleri arasında toplam {{total_days}} iş günü sürecek {{leave_type}} talebiniz sisteme kaydedilmiştir.

{{additional_notes}}

Onay sürecini uygulama üzerinden takip edebilirsiniz.

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "Adınıza İzin Talebi",
      htmlBlock([
        "Merhaba <strong>{{employee_name}}</strong>,",
        "<strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> arası <strong>{{total_days}}</strong> iş günü <strong>{{leave_type}}</strong> talebiniz oluşturulmuştur.",
        "{{additional_notes}}",
        "Onay sürecini uygulama üzerinden takip edebilirsiniz.",
      ]) + `<p style="color:#64748b;font-size:13px;">{{company_name}} İnsan Kaynakları</p>`
    ),
  },
  {
    type: "HR_NOTIFICATION",
    label: "Yedek personel bildirimi",
    stage: "Talep oluşturuldu",
    recipient: "Önerilen yedek personel",
    description: "İzin talebinde yedek olarak seçilen personele gider.",
    variables: ["employee_name", "start_date", "end_date", "total_days", "leave_type", "company_name"],
    subject: "Yedek Personel Önerisi: {{employee_name}}",
    body: `Merhaba,

{{employee_name}} adlı personel {{start_date}} – {{end_date}} tarihleri arasında ({{total_days}} gün) izinli olacaktır ve sizi yedek personel olarak önermiştir.

İzin türü: {{leave_type}}

Lütfen bu dönemde görev dağılımını planlayınız.

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "Yedek Personel Önerisi",
      htmlBlock([
        "<strong>{{employee_name}}</strong> adlı personel <strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> arasında izinli olacak ve sizi yedek personel olarak önermiştir.",
        "Süre: <strong>{{total_days}}</strong> gün · Tür: <strong>{{leave_type}}</strong>",
        "Lütfen bu dönemde görev dağılımını planlayınız.",
      ]) + `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`
    ),
  },
  {
    type: "MANAGER_APPROVED",
    label: "Ara onay — sonraki onaylayıcı",
    stage: "Yönetici onayı sonrası",
    recipient: "Sıradaki onaylayıcı",
    description: "Bir onay kademesi geçildikten sonra sonraki onaylayıcıya gider.",
    variables: [...V.common],
    subject: "Onayınızı Bekleyen İzin: {{employee_name}}",
    body: `Sayın {{manager_name}},

{{employee_name}} adlı personelin izin talebi bir önceki onay aşamasından geçmiştir. Sizden onay beklenmektedir.

Tarih: {{start_date}} – {{end_date}} ({{total_days}} gün)
İzin türü: {{leave_type}}
{{additional_notes}}

Onay bağlantısı: {{approval_link}}

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "Sıradaki Onay Adımı",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "<strong>{{employee_name}}</strong> adlı personelin izin talebi önceki aşamadan geçmiştir; sizden onay beklenmektedir.",
        "Tarih: <strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> (<strong>{{total_days}}</strong> gün)",
        "İzin türü: <strong>{{leave_type}}</strong>",
        "{{additional_notes}}",
      ]) +
        mailButton("{{approval_link}}", "Onayla veya Reddet") +
        `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`
    ),
  },
  {
    type: "FINAL_APPROVAL",
    label: "Nihai onay",
    stage: "Tüm onaylar tamamlandı",
    recipient: "İzin sahibi (çalışan)",
    description: "İzin talebi tamamen onaylandığında çalışana gider.",
    variables: [...V.common],
    subject: "İzin Talebiniz Onaylandı",
    body: `Merhaba {{employee_name}},

{{start_date}} – {{end_date}} tarihleri arasındaki {{total_days}} günlük {{leave_type}} talebiniz onaylanmıştır.

{{additional_notes}}

İmzalı izin formunuzu İK departmanına teslim etmeyi unutmayınız.

İyi dinlenmeler dileriz.
{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "İzin Talebiniz Onaylandı",
      htmlBlock([
        "Merhaba <strong>{{employee_name}}</strong>,",
        "<strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> arası <strong>{{total_days}}</strong> günlük <strong>{{leave_type}}</strong> talebiniz <strong style=\"color:#059669;\">onaylanmıştır</strong>.",
        "{{additional_notes}}",
        "İmzalı izin formunuzu İK departmanına teslim etmeyi unutmayınız.",
        "İyi dinlenmeler dileriz.",
      ]) + `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`,
      "#059669"
    ),
  },
  {
    type: "REQUEST_REJECTED",
    label: "İzin reddi",
    stage: "Onay reddedildi",
    recipient: "İzin sahibi (çalışan)",
    description: "Talep reddedildiğinde çalışana gider.",
    variables: [...V.common],
    subject: "İzin Talebiniz Reddedildi",
    body: `Merhaba {{employee_name}},

{{start_date}} – {{end_date}} tarihleri arasındaki {{leave_type}} talebiniz reddedilmiştir.

Red gerekçesi: {{rejection_reason}}

Sorularınız için yöneticiniz veya İK departmanı ile iletişime geçebilirsiniz.

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "İzin Talebi Reddedildi",
      htmlBlock([
        "Merhaba <strong>{{employee_name}}</strong>,",
        "<strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> arası <strong>{{leave_type}}</strong> talebiniz reddedilmiştir.",
      ]) +
        mailNotice("Red gerekçesi: {{rejection_reason}}", "warn") +
        `<p style="color:#64748b;font-size:13px;">{{company_name}} İnsan Kaynakları</p>`,
      "#dc2626"
    ),
  },
  {
    type: "REQUEST_CANCELLED",
    label: "İzin iptali",
    stage: "Talep iptal edildi",
    recipient: "İzin sahibi + yönetici bilgilendirme",
    description: "Onay bekleyen veya onaylı izin iptal edildiğinde ilgili taraflara gider.",
    variables: [...V.common],
    subject: "İzin Talebi İptal Edildi: {{employee_name}}",
    body: `Merhaba {{employee_name}},

{{start_date}} – {{end_date}} tarihleri arasındaki {{total_days}} günlük {{leave_type}} talebiniz iptal edilmiştir.

İptal gerekçesi: {{cancellation_reason}}

{{additional_notes}}

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "İzin Talebi İptal Edildi",
      htmlBlock([
        "Merhaba <strong>{{employee_name}}</strong>,",
        "<strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> arası <strong>{{total_days}}</strong> günlük <strong>{{leave_type}}</strong> talebiniz iptal edilmiştir.",
      ]) +
        mailNotice("İptal gerekçesi: {{cancellation_reason}}", "warn") +
        `<p>{{additional_notes}}</p>` +
        `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`,
      "#64748b"
    ),
  },
  {
    type: "REMINDER",
    label: "Onay hatırlatması",
    stage: "Bekleyen onay",
    recipient: "Onay bekleyen yönetici",
    description: "Belirli süre geçmiş ve hâlâ onaylanmamış talepler için.",
    variables: [...V.common],
    subject: "Hatırlatma: Bekleyen İzin Onayı — {{employee_name}}",
    body: `Sayın {{manager_name}},

{{employee_name}} adlı personelin {{start_date}} – {{end_date}} tarihli izin talebi hâlâ onayınızı beklemektedir.

İzin türü: {{leave_type}} · Süre: {{total_days}} gün

Onay bağlantısı: {{approval_link}}

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "Onay Hatırlatması",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "<strong>{{employee_name}}</strong> adlı personelin izin talebi hâlâ onayınızı beklemektedir.",
        "Tarih: <strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> · <strong>{{total_days}}</strong> gün",
      ]) +
        mailButton("{{approval_link}}", "Şimdi Onayla") +
        `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`,
      "#d97706"
    ),
  },
  {
    type: "MISSING_FORM",
    label: "Eksik imzalı form",
    stage: "Onay sonrası evrak",
    recipient: "İzin sahibi (çalışan)",
    description: "Onaylanmış ancak imzalı form teslim edilmemiş izinler için hatırlatma.",
    variables: [...V.common],
    subject: "Hatırlatma: İzin Formunuzu Teslim Edin",
    body: `Merhaba {{employee_name}},

{{start_date}} – {{end_date}} tarihli onaylı izniniz için imzalı form henüz İK departmanına ulaşmamıştır.

Lütfen en kısa sürede formu imzalayıp teslim ediniz.

{{company_name}} İnsan Kaynakları`,
    bodyHtml: wrapMailHtml(
      "İmzalı Form Bekleniyor",
      htmlBlock([
        "Merhaba <strong>{{employee_name}}</strong>,",
        "<strong>{{start_date}}</strong> – <strong>{{end_date}}</strong> tarihli onaylı izniniz için imzalı form henüz İK departmanına ulaşmamıştır.",
        "Lütfen en kısa sürede formu imzalayıp teslim ediniz.",
      ]) + `<p style="color:#64748b;font-size:13px;">{{company_name}}</p>`,
      "#d97706"
    ),
  },
];

export const LEAVE_MAIL_TYPES = LEAVE_MAIL_CATALOG.map((e) => e.type);

export function getLeaveMailCatalogEntry(type: string): MailCatalogEntry | undefined {
  return LEAVE_MAIL_CATALOG.find((e) => e.type === type);
}

export const SYSTEM_MAIL_TENANT_ID = "SYSTEM";
