import { mailButton, mailNotice, wrapMailHtml } from "./html-wrap";
import { KVKK_PLAIN, corporateSignoff, requestSummaryBlock, htmlSummaryTable } from "./corporate-copy";
import { htmlBlock, KVKK_HTML } from "./builder";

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
    "department_name",
    "reference_no",
    "date",
    "additional_notes",
    "submitter_name",
    "cancellation_reason",
    "rejection_reason",
    "approval_link",
    "portal_url",
    "hr_email",
    "hr_phone",
    "kvkk_url",
    "approver_name",
  ],
};

const LEAVE_SUMMARY_PLAIN = requestSummaryBlock([
  "Referans No     : {{reference_no}}",
  "Personel        : {{employee_name}}",
  "Departman       : {{department_name}}",
  "İzin Türü       : {{leave_type}}",
  "Başlangıç       : {{start_date}}",
  "Bitiş           : {{end_date}}",
  "Süre (iş günü)  : {{total_days}}",
]);

const LEAVE_SUMMARY_HTML = htmlSummaryTable([
  ["Referans No", "{{reference_no}}"],
  ["Personel", "{{employee_name}}"],
  ["Departman", "{{department_name}}"],
  ["İzin Türü", "{{leave_type}}"],
  ["Tarih Aralığı", "{{start_date}} – {{end_date}}"],
  ["Süre", "{{total_days}} iş günü"],
]);

const LEAVE_LEGAL =
  "4857 sayılı İş Kanunu md. 53-56 kapsamında ücretli izin hakları dikkate alınarak değerlendirilmelidir. Onay sonrası imzalı izin formunun İK'ya teslimi zorunludur.";

function leaveFooterHtml() {
  return KVKK_HTML;
}

export const LEAVE_MAIL_CATALOG: MailCatalogEntry[] = [
  {
    type: "REQUEST_SUBMITTED",
    label: "Yeni izin talebi (onaylayıcı)",
    stage: "Talep oluşturuldu",
    recipient: "1. onaylayıcı (yönetici)",
    description: "Çalışan veya vekili izin talebi oluşturduğunda birim yöneticisine resmi onay bildirimi.",
    variables: [...V.common],
    subject: "[İzin] Onayınızı Bekleyen Talep — {{employee_name}} | Ref: {{reference_no}}",
    body: `Sayın {{manager_name}},

{{company_name}} bünyesinde {{department_name}} departmanında görev yapan {{employee_name}} tarafından {{date}} tarihinde izin talebi oluşturulmuş olup onayınıza sunulmuştur.

${LEAVE_SUMMARY_PLAIN}
{{additional_notes}}

${LEAVE_LEGAL}

Onay veya ret: {{approval_link}}

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "Onay Bekleyen İzin Talebi",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "<strong>{{employee_name}}</strong> ({{department_name}}) izin talebini onayınıza sunmuştur.",
      ]) + LEAVE_SUMMARY_HTML + mailNotice(LEAVE_LEGAL, "info") + mailButton("{{approval_link}}", "Talebi İncele ve Onayla") + leaveFooterHtml(),
      "#059669"
    ),
  },
  {
    type: "EMPLOYEE_REQUEST_CREATED",
    label: "Talebiniz kayda alındı",
    stage: "Talep kaydı",
    recipient: "İzin sahibi (çalışan)",
    description: "İzin talebi sisteme kaydedildiğinde çalışana resmi teyit maili.",
    variables: [...V.common],
    subject: "[İzin] Talebiniz Kayda Alındı — Ref: {{reference_no}}",
    body: `Sayın {{employee_name}},

{{date}} tarihinde ilettiğiniz izin talebi {{company_name}} İK sistemine kaydedilmiştir.

${LEAVE_SUMMARY_PLAIN}

Talebiniz birim yöneticinize iletilmiştir.

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "İzin Talebiniz Alındı",
      htmlBlock(["Sayın <strong>{{employee_name}}</strong>,", "İzin talebiniz kayda alınmıştır."]) +
        LEAVE_SUMMARY_HTML + mailButton("{{portal_url}}", "Durumu Görüntüle") + leaveFooterHtml(),
      "#059669"
    ),
  },
  {
    type: "HR_NOTIFICATION",
    label: "Yedek personel bildirimi",
    stage: "Talep oluşturuldu",
    recipient: "Önerilen yedek personel",
    description: "İzin talebinde yedek olarak seçilen personele resmi görev devri bildirimi.",
    variables: [...V.common],
    subject: "[İzin] Yedek Personel Görevlendirmesi — {{employee_name}}",
    body: `Sayın İlgili,

${LEAVE_SUMMARY_PLAIN}

{{employee_name}} adlı personelin izinli olacağı dönemde yedek personel olarak görevlendirilmiş bulunmaktasınız. Lütfen iş sürekliliği planını birim yöneticinizle koordine ediniz.

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "Yedek Personel Bildirimi",
      htmlBlock([
        "<strong>{{employee_name}}</strong> izinli olacağı dönemde yedek personel olarak görevlendirildiniz.",
      ]) + LEAVE_SUMMARY_HTML + leaveFooterHtml(),
      "#6366f1"
    ),
  },
  {
    type: "MANAGER_APPROVED",
    label: "Ara onay — sonraki onaylayıcı",
    stage: "Yönetici onayı sonrası",
    recipient: "Sıradaki onaylayıcı",
    description: "Bir onay kademesi geçildikten sonra sonraki onaylayıcıya resmi bildirim.",
    variables: [...V.common],
    subject: "[İzin] Sıradaki Onay Adımı — {{employee_name}} | Ref: {{reference_no}}",
    body: `Sayın {{manager_name}},

{{employee_name}} adlı personelin izin talebi bir önceki onay aşamasından geçmiş olup değerlendirmenize sunulmuştur.

${LEAVE_SUMMARY_PLAIN}
{{additional_notes}}

{{approval_link}}

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "Sıradaki Onay Adımı",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "İzin talebi önceki aşamadan geçmiştir; onayınız beklenmektedir.",
      ]) + LEAVE_SUMMARY_HTML + mailButton("{{approval_link}}", "Onayla veya Reddet") + leaveFooterHtml()
    ),
  },
  {
    type: "FINAL_APPROVAL",
    label: "Nihai onay",
    stage: "Tüm onaylar tamamlandı",
    recipient: "İzin sahibi (çalışan)",
    description: "İzin talebi tamamen onaylandığında çalışana resmi onay yazısı.",
    variables: [...V.common],
    subject: "[İzin] Talebiniz Onaylandı — Ref: {{reference_no}}",
    body: `Sayın {{employee_name}},

${LEAVE_SUMMARY_PLAIN}

Talebiniz {{date}} tarihinde ONAYLANMIŞTIR. İmzalı izin formunuzu en geç izin başlangıcından önce İK departmanına teslim etmeniz gerekmektedir.

${LEAVE_LEGAL}

İyi dinlenmeler dileriz.

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "İzin Talebiniz Onaylandı",
      htmlBlock([
        "Sayın <strong>{{employee_name}}</strong>,",
        "İzin talebiniz <strong style=\"color:#059669;\">onaylanmıştır</strong>.",
        "İmzalı formu İK'ya teslim etmeyi unutmayınız.",
      ]) + LEAVE_SUMMARY_HTML + leaveFooterHtml(),
      "#059669"
    ),
  },
  {
    type: "REQUEST_REJECTED",
    label: "İzin reddi",
    stage: "Onay reddedildi",
    recipient: "İzin sahibi (çalışan)",
    description: "Talep reddedildiğinde gerekçeli resmi bildirim.",
    variables: [...V.common],
    subject: "[İzin] Talebiniz Reddedildi — Ref: {{reference_no}}",
    body: `Sayın {{employee_name}},

${LEAVE_SUMMARY_PLAIN}

RED GEREKÇESİ: {{rejection_reason}}

Sorularınız için birim yöneticiniz veya {{hr_email}}.

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "İzin Talebi Reddedildi",
      htmlBlock(["Sayın <strong>{{employee_name}}</strong>,", "İzin talebiniz reddedilmiştir."]) +
        LEAVE_SUMMARY_HTML + mailNotice("Red gerekçesi: {{rejection_reason}}", "warn") + leaveFooterHtml(),
      "#dc2626"
    ),
  },
  {
    type: "REQUEST_CANCELLED",
    label: "İzin iptali",
    stage: "Talep iptal edildi",
    recipient: "İzin sahibi + yönetici bilgilendirme",
    description: "İzin iptal edildiğinde ilgili taraflara resmi iptal bildirimi.",
    variables: [...V.common],
    subject: "[İzin] Talep İptal Edildi — Ref: {{reference_no}}",
    body: `Sayın {{employee_name}},

${LEAVE_SUMMARY_PLAIN}

İPTAL GEREKÇESİ: {{cancellation_reason}}
{{additional_notes}}

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "İzin Talebi İptal Edildi",
      htmlBlock(["Sayın <strong>{{employee_name}}</strong>,", "İzin talebiniz iptal edilmiştir."]) +
        mailNotice("Gerekçe: {{cancellation_reason}}", "warn") + LEAVE_SUMMARY_HTML + leaveFooterHtml(),
      "#64748b"
    ),
  },
  {
    type: "REMINDER",
    label: "Onay hatırlatması",
    stage: "Bekleyen onay",
    recipient: "Onay bekleyen yönetici",
    description: "SLA aşımına yaklaşan izin onayları için resmi hatırlatma.",
    variables: [...V.common],
    subject: "[İzin] Hatırlatma — Onay Bekleyen Talep | {{employee_name}}",
    body: `Sayın {{manager_name}},

${LEAVE_SUMMARY_PLAIN}

Talep hâlâ onayınızı beklemektedir. Operasyonel süreklilik açısından en kısa sürede değerlendirmenizi rica ederiz.

{{approval_link}}

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "Onay Hatırlatması",
      htmlBlock([
        "Sayın <strong>{{manager_name}}</strong>,",
        "Bekleyen izin onay talebiniz bulunmaktadır.",
      ]) + LEAVE_SUMMARY_HTML + mailButton("{{approval_link}}", "Şimdi Onayla") + leaveFooterHtml(),
      "#d97706"
    ),
  },
  {
    type: "MISSING_FORM",
    label: "Eksik imzalı form",
    stage: "Onay sonrası evrak",
    recipient: "İzin sahibi (çalışan)",
    description: "Onaylanmış ancak imzalı form teslim edilmemiş izinler için resmi evrak hatırlatması.",
    variables: [...V.common],
    subject: "[İzin] Hatırlatma: İmzalı İzin Formu Bekleniyor",
    body: `Sayın {{employee_name}},

${LEAVE_SUMMARY_PLAIN}

Onaylı izninize ilişkin imzalı form henüz İK departmanına ulaşmamıştır. 4857 sayılı İş Kanunu ve şirket prosedürleri gereği formun izin başlangıcından önce teslim edilmesi zorunludur.

${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: wrapMailHtml(
      "İmzalı Form Bekleniyor",
      htmlBlock([
        "Sayın <strong>{{employee_name}}</strong>,",
        "Onaylı izniniz için imzalı form henüz İK'ya ulaşmamıştır.",
      ]) + LEAVE_SUMMARY_HTML + mailNotice("Formu en kısa sürede imzalayıp İK'ya teslim ediniz.", "warn") + leaveFooterHtml(),
      "#d97706"
    ),
  },
];

export const LEAVE_MAIL_TYPES = LEAVE_MAIL_CATALOG.map((e) => e.type);

export function getLeaveMailCatalogEntry(type: string): MailCatalogEntry | undefined {
  return LEAVE_MAIL_CATALOG.find((e) => e.type === type);
}

export const SYSTEM_MAIL_TENANT_ID = "SYSTEM";
