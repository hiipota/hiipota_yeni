import { mailButton, mailNotice, wrapMailHtml } from "./html-wrap";
import type { MailCatalogEntry } from "./types";
import { COMMON_VARS } from "./types";

const KVKK_PLAIN = `
---
GİZLİLİK VE KVKK BİLGİLENDİRMESİ
Bu e-posta yalnızca ilgili kişiye ve iş sürecinin yürütülmesi amacıyla gönderilmiştir. İçeriği gizlidir; yetkisiz kişilerle paylaşmayınız.
6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında kişisel verileriniz; iş sözleşmesi, İş Kanunu (4857) ve ilgili mevzuat çerçevesinde işlenmektedir. Aydınlatma metnine {{kvkk_url}} adresinden ulaşabilirsiniz.
Bu mesaj otomatik olarak oluşturulmuştur; lütfen doğrudan yanıtlamayınız. Sorularınız için İK: {{hr_email}} | {{hr_phone}}`;

const KVKK_HTML = mailNotice(
  `<strong>Gizlilik ve KVKK:</strong> Bu e-posta yalnızca alıcısına özeldir. Kişisel verileriniz 6698 sayılı KVKK ve İş Kanunu (4857) kapsamında işlenmektedir. <a href="{{kvkk_url}}" style="color:inherit;">Aydınlatma metni</a> · İK: {{hr_email}} · Bu mesaj otomatik gönderilmiştir; yanıtlamayınız.`,
  "info"
);

function htmlBlock(lines: string[]): string {
  return lines.map((l) => `<p style="margin:0 0 16px;">${l}</p>`).join("");
}

function uniqueVars(extra: string[]): string[] {
  return [...new Set([...COMMON_VARS, ...extra])];
}

export type ApprovalModuleSpec = {
  module: string;
  moduleLabel: string;
  entity: string;
  entityShort: string;
  extraVars?: string[];
  accent?: string;
  legalNote?: string;
  detailLine?: string;
};

export function buildApprovalFlowTemplates(spec: ApprovalModuleSpec): MailCatalogEntry[] {
  const {
    module,
    moduleLabel,
    entity,
    entityShort,
    extraVars = [],
    accent = "#4f46e5",
    legalNote,
    detailLine = "{{details}}",
  } = spec;

  const vars = uniqueVars(extraVars);
  const legal = legalNote
    ? `\n\nYasal/Uyum Notu: ${legalNote}`
    : "";
  const legalHtml = legalNote
    ? mailNotice(`<strong>Uyum Notu:</strong> ${legalNote}`, "warn")
    : "";

  return [
    {
      module,
      type: "REQUEST_SUBMITTED",
      label: `Yeni ${entityShort} (onaylayıcı)`,
      stage: "Talep oluşturuldu",
      recipient: "1. onaylayıcı",
      description: `${moduleLabel} modülünde yeni talep oluşturulduğunda onaylayıcıya gider.`,
      variables: vars,
      subject: `[${moduleLabel}] Onayınızı Bekleyen Talep — {{reference_no}}`,
      body: `Sayın {{manager_name}},

{{employee_name}} adlı personel tarafından yeni bir ${entity} oluşturulmuştur.

Referans: {{reference_no}}
${detailLine}
{{additional_notes}}

Onaylamak veya reddetmek için:
{{approval_link}}

İşlem süresince talep sahibi bilgilendirilecektir.${legal}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        `Onay Bekleyen ${entityShort}`,
        htmlBlock([
          "Sayın <strong>{{manager_name}}</strong>,",
          "<strong>{{employee_name}}</strong> adlı personel yeni bir talep oluşturmuştur.",
          `Referans: <strong>{{reference_no}}</strong>`,
          detailLine,
          "{{additional_notes}}",
        ]) +
          legalHtml +
          mailButton("{{approval_link}}", "Talebi İncele ve Onayla") +
          KVKK_HTML,
        accent
      ),
    },
    {
      module,
      type: "EMPLOYEE_REQUEST_CREATED",
      label: "Talebiniz alındı",
      stage: "Talep kaydı",
      recipient: "Talep sahibi",
      description: `Talep sisteme kaydedildiğinde çalışana onay bilgisi.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Alındı — {{reference_no}}`,
      body: `Sayın {{employee_name}},

${entityShort} talebiniz {{date}} tarihinde sisteme kaydedilmiştir.

Referans: {{reference_no}}
${detailLine}

Talebiniz onay sürecine alınmıştır. Sonuç e-posta ile bildirilecektir.

{{portal_url}} üzerinden durumu takip edebilirsiniz.${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talebiniz Alındı",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Talebiniz sisteme kaydedilmiştir.",
          `Referans: <strong>{{reference_no}}</strong>`,
          detailLine,
          "Onay süreci tamamlandığında bilgilendirileceksiniz.",
        ]) + mailButton("{{portal_url}}", "Portaldan Takip Et") + KVKK_HTML,
        accent
      ),
    },
    {
      module,
      type: "APPROVED",
      label: "Talep onaylandı",
      stage: "Onay tamamlandı",
      recipient: "Talep sahibi",
      description: `Tüm onay adımları tamamlandığında çalışana gönderilir.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Onaylandı — {{reference_no}}`,
      body: `Sayın {{employee_name}},

{{reference_no}} referanslı ${entityShort} talebiniz {{date}} tarihinde onaylanmıştır.

${detailLine}

Onaylayan: {{approver_name}}

İşlemin uygulanması için gerekli adımlar ilgili birim tarafından yürütülecektir.${legal}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep Onaylandı",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Talebiniz <strong>onaylanmıştır</strong>.",
          `Referans: <strong>{{reference_no}}</strong>`,
          detailLine,
          "Onaylayan: <strong>{{approver_name}}</strong>",
        ]) + legalHtml + KVKK_HTML,
        "#059669"
      ),
    },
    {
      module,
      type: "REQUEST_REJECTED",
      label: "Talep reddedildi",
      stage: "Red",
      recipient: "Talep sahibi",
      description: `Onaylayıcı talebi reddettiğinde çalışana gider.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Reddedildi — {{reference_no}}`,
      body: `Sayın {{employee_name}},

{{reference_no}} referanslı ${entityShort} talebiniz reddedilmiştir.

Red gerekçesi: {{rejection_reason}}

Sorularınız için birim yöneticiniz veya İK ile iletişime geçebilirsiniz.${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep Reddedildi",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Talebiniz reddedilmiştir.",
          `Referans: <strong>{{reference_no}}</strong>`,
        ]) +
          mailNotice("<strong>Red gerekçesi:</strong> {{rejection_reason}}", "warn") +
          KVKK_HTML,
        "#dc2626"
      ),
    },
    {
      module,
      type: "REQUEST_CANCELLED",
      label: "Talep iptal edildi",
      stage: "İptal",
      recipient: "Talep sahibi ve bekleyen onaylayıcılar",
      description: `Talep iptal edildiğinde ilgili taraflara bilgilendirme.`,
      variables: vars,
      subject: `[${moduleLabel}] Talep İptal Edildi — {{reference_no}}`,
      body: `Sayın ilgili,

{{reference_no}} referanslı ${entityShort} talebi iptal edilmiştir.

İptal gerekçesi: {{cancellation_reason}}

Bu talep için bekleyen onay işlemleri geçersiz sayılmıştır.${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep İptal Edildi",
        htmlBlock([
          `<strong>{{reference_no}}</strong> referanslı talep iptal edilmiştir.`,
        ]) +
          mailNotice("<strong>İptal gerekçesi:</strong> {{cancellation_reason}}", "warn") +
          KVKK_HTML,
        "#64748b"
      ),
    },
    {
      module,
      type: "REMINDER",
      label: "Onay hatırlatması",
      stage: "Bekleyen onay",
      recipient: "Onaylayıcı",
      description: `Belirli süre yanıtsız kalan talepler için hatırlatma.`,
      variables: vars,
      subject: `[${moduleLabel}] Hatırlatma: Onay Bekleyen Talep — {{reference_no}}`,
      body: `Sayın {{manager_name}},

{{reference_no}} referanslı ${entityShort} talebi hâlâ onayınızı beklemektedir.

Talep sahibi: {{employee_name}}
${detailLine}

Lütfen en kısa sürede işlem yapınız:
{{approval_link}}

İş Kanunu ve şirket prosedürleri gereği onay sürelerinin aşılması operasyonel risk oluşturabilir.${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Onay Hatırlatması",
        htmlBlock([
          "Sayın <strong>{{manager_name}}</strong>,",
          "Bekleyen bir onay talebiniz bulunmaktadır.",
          `Referans: <strong>{{reference_no}}</strong> · Talep sahibi: <strong>{{employee_name}}</strong>`,
        ]) +
          mailButton("{{approval_link}}", "Şimdi İncele") +
          KVKK_HTML,
        "#d97706"
      ),
    },
    {
      module,
      type: "HR_NOTIFICATION",
      label: "İK bilgilendirme",
      stage: "İK kaydı",
      recipient: "İnsan Kaynakları",
      description: `Onaylanan veya kritik talepler İK'ya bildirilir.`,
      variables: vars,
      subject: `[${moduleLabel}] İK Bilgilendirme — {{reference_no}}`,
      body: `İnsan Kaynakları Ekibi,

{{employee_name}} ({{department_name}}) için ${entityShort} kaydı güncellenmiştir.

Referans: {{reference_no}}
Durum: Onaylandı / İşlem gerektiriyor
${detailLine}

Personel dosyası ve bordro/operasyon süreçlerinin kontrol edilmesi önerilir.${legal}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "İK Bilgilendirme",
        htmlBlock([
          "<strong>{{employee_name}}</strong> · {{department_name}}",
          `Referans: <strong>{{reference_no}}</strong>`,
          detailLine,
          "Personel dosyası ve operasyon süreçlerinin kontrol edilmesi önerilir.",
        ]) + legalHtml + KVKK_HTML,
        "#6366f1"
      ),
    },
  ];
}

export function buildSimpleTemplates(
  module: string,
  moduleLabel: string,
  templates: Omit<MailCatalogEntry, "module">[]
): MailCatalogEntry[] {
  return templates.map((t) => ({
    ...t,
    module,
    variables: uniqueVars(t.variables),
    body: t.body + KVKK_PLAIN,
    bodyHtml: t.bodyHtml.replace(
      /<tr><td style="background:#f8fafc/,
      `<tr><td style="padding:0 32px 16px">${KVKK_HTML}</td></tr><tr><td style="background:#f8fafc`
    ),
  }));
}

export { htmlBlock, KVKK_PLAIN, KVKK_HTML, uniqueVars };
