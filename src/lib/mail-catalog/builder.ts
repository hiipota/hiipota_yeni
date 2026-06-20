import { mailButton, mailNotice, wrapMailHtml } from "./html-wrap";
import type { MailCatalogEntry } from "./types";
import { COMMON_VARS } from "./types";
import {
  KVKK_PLAIN,
  corporateSignoff,
  requestSummaryBlock,
  htmlSummaryTable,
} from "./corporate-copy";

const KVKK_HTML = mailNotice(
  `<strong>KVKK &amp; Gizlilik:</strong> Bu bildirim {{company_name}} tarafından otomatik gönderilmiştir. Kişisel verileriniz 6698 sayılı KVKK ve 4857 sayılı İş Kanunu kapsamında işlenir. <a href="{{kvkk_url}}" style="color:inherit;">Aydınlatma metni</a> · {{hr_email}} · Yanıtlamayınız.`,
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
    detailLine = "Detay: {{details}}",
  } = spec;

  const vars = uniqueVars(extraVars);
  const legal = legalNote ? `\n\nYasal/Uyum Notu: ${legalNote}` : "";
  const legalHtml = legalNote ? mailNotice(`<strong>Uyum Notu:</strong> ${legalNote}`, "warn") : "";

  const summaryPlain = requestSummaryBlock([
    `Referans No     : {{reference_no}}`,
    `Talep Sahibi    : {{employee_name}}`,
    `Departman       : {{department_name}}`,
    `Talep Tarihi    : {{date}}`,
    detailLine.replace("Detay: ", "Detay           : "),
  ]);

  const summaryHtml = htmlSummaryTable([
    ["Referans No", "{{reference_no}}"],
    ["Talep Sahibi", "{{employee_name}}"],
    ["Departman", "{{department_name}}"],
    ["Talep Tarihi", "{{date}}"],
    ["Detay", detailLine.replace("Detay: ", "").replace("{{details}}", "{{details}}")],
  ]);

  return [
    {
      module,
      type: "REQUEST_SUBMITTED",
      label: `Yeni ${entityShort} (onaylayıcı)`,
      stage: "Talep oluşturuldu",
      recipient: "1. onaylayıcı",
      description: `${moduleLabel} modülünde yeni talep oluşturulduğunda birim yöneticisine gider.`,
      variables: vars,
      subject: `[${moduleLabel}] Onayınızı Bekleyen Talep — Ref: {{reference_no}} | {{employee_name}}`,
      body: `Sayın {{manager_name}},

{{company_name}} bünyesinde görev yapan {{employee_name}} ({{department_name}}) tarafından {{date}} tarihinde yeni bir ${entity} oluşturulmuş olup onayınıza sunulmuştur.

${summaryPlain}

${legalNote ? `Değerlendirme sırasında dikkate alınması gereken mevzuat/uyum notu: ${legalNote}` : "Talep, şirket iç yönetmelikleri ve yetki matrisi çerçevesinde değerlendirilmelidir."}

Onay veya ret işleminizi aşağıdaki güvenli bağlantı üzerinden gerçekleştirebilirsiniz:
{{approval_link}}

İşlem kayıt altına alınacaktır. Talep sahibi süreç sonucu hakkında ayrıca bilgilendirilecektir.

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        `Onay Bekleyen ${entityShort}`,
        htmlBlock([
          "Sayın <strong>{{manager_name}}</strong>,",
          "<strong>{{employee_name}}</strong> ({{department_name}}) tarafından oluşturulan talep onayınıza sunulmuştur.",
        ]) + summaryHtml + legalHtml + mailButton("{{approval_link}}", "Talebi İncele ve Onayla") + KVKK_HTML,
        accent
      ),
    },
    {
      module,
      type: "EMPLOYEE_REQUEST_CREATED",
      label: "Talebiniz alındı",
      stage: "Talep kaydı",
      recipient: "Talep sahibi",
      description: `Talep sisteme kaydedildiğinde çalışana resmi onay bilgisi.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Kayda Alındı — Ref: {{reference_no}}`,
      body: `Sayın {{employee_name}},

${entityShort} talebiniz {{date}} tarihinde {{company_name}} İK sistemine kaydedilmiştir.

${summaryPlain}

Talebiniz birim yöneticinizin onayına iletilmiştir. Süreç tamamlandığında sonuç tarafınıza e-posta ile bildirilecektir. Güncel durumu {{portal_url}} adresinden takip edebilirsiniz.

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talebiniz Kayda Alındı",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Talebiniz başarıyla kaydedilmiş ve onay sürecine alınmıştır.",
        ]) + summaryHtml + mailButton("{{portal_url}}", "Portaldan Durumu Görüntüle") + KVKK_HTML,
        accent
      ),
    },
    {
      module,
      type: "APPROVED",
      label: "Talep onaylandı",
      stage: "Onay tamamlandı",
      recipient: "Talep sahibi",
      description: `Tüm onay adımları tamamlandığında çalışana resmi onay yazısı.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Onaylandı — Ref: {{reference_no}}`,
      body: `Sayın {{employee_name}},

{{reference_no}} referans numaralı ${entityShort} talebiniz {{date}} tarihinde yetkili onaylayıcılar tarafından ONAYLANMIŞTIR.

${summaryPlain}
Onaylayan: {{approver_name}}

${legalNote || "Onaylanan talep ilgili birimler nezdinde uygulanmak üzere işleme alınacaktır."}

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep Onaylandı",
        htmlBlock([
          "Sayın <strong>{{employee_name}}</strong>,",
          "Talebiniz <strong style=\"color:#059669;\">onaylanmıştır</strong>.",
        ]) + summaryHtml + htmlBlock(["Onaylayan: <strong>{{approver_name}}</strong>"]) + legalHtml + KVKK_HTML,
        "#059669"
      ),
    },
    {
      module,
      type: "REQUEST_REJECTED",
      label: "Talep reddedildi",
      stage: "Red",
      recipient: "Talep sahibi",
      description: `Onaylayıcı talebi reddettiğinde gerekçeli resmi bildirim.`,
      variables: vars,
      subject: `[${moduleLabel}] Talebiniz Reddedildi — Ref: {{reference_no}}`,
      body: `Sayın {{employee_name}},

{{reference_no}} referans numaralı ${entityShort} talebiniz {{date}} tarihinde değerlendirilmiş olup uygun bulunmamıştır.

RED GEREKÇESİ
─────────────
{{rejection_reason}}

Gerekçe hakkında birim yöneticiniz veya İK departmanımızdan ({{hr_email}}) ek bilgi alabilirsiniz. Yeni bir talep oluşturmanız mümkündür.

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep Reddedildi",
        htmlBlock(["Sayın <strong>{{employee_name}}</strong>,", "Talebiniz reddedilmiştir."]) +
          mailNotice("<strong>Red gerekçesi:</strong><br>{{rejection_reason}}", "warn") +
          summaryHtml + KVKK_HTML,
        "#dc2626"
      ),
    },
    {
      module,
      type: "REQUEST_CANCELLED",
      label: "Talep iptal edildi",
      stage: "İptal",
      recipient: "Talep sahibi ve bekleyen onaylayıcılar",
      description: `Talep iptal edildiğinde tüm ilgili taraflara resmi iptal bildirimi.`,
      variables: vars,
      subject: `[${moduleLabel}] Talep İptal Edildi — Ref: {{reference_no}}`,
      body: `Sayın İlgili,

{{reference_no}} referans numaralı ${entityShort} talebi {{date}} tarihinde iptal edilmiştir.

İPTAL GEREKÇESİ
───────────────
{{cancellation_reason}}

Bu talebe ilişkin bekleyen onay adımları geçersiz sayılmıştır. Ek bilgi için {{hr_email}}.

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Talep İptal Edildi",
        mailNotice("<strong>{{reference_no}}</strong> referanslı talep iptal edilmiştir.<br><strong>Gerekçe:</strong> {{cancellation_reason}}", "warn") +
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
      description: `SLA aşımına yaklaşan talepler için resmi hatırlatma.`,
      variables: vars,
      subject: `[${moduleLabel}] Hatırlatma — Onay Bekleyen Talep Ref: {{reference_no}}`,
      body: `Sayın {{manager_name}},

${summaryPlain}

Yukarıda özetlenen talep onayınızı beklemektedir. Operasyonel süreklilik ve İş Kanunu kapsamındaki yanıt süreleri açısından en kısa sürede değerlendirmenizi rica ederiz.

{{approval_link}}

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "Onay Hatırlatması",
        htmlBlock([
          "Sayın <strong>{{manager_name}}</strong>,",
          "Onayınızı bekleyen acil bir talep bulunmaktadır.",
        ]) + summaryHtml + mailButton("{{approval_link}}", "Şimdi Değerlendir") + KVKK_HTML,
        "#d97706"
      ),
    },
    {
      module,
      type: "HR_NOTIFICATION",
      label: "İK bilgilendirme",
      stage: "İK kaydı",
      recipient: "İnsan Kaynakları",
      description: `Onaylanan veya kritik talepler İK'ya resmi kayıt bildirimi.`,
      variables: vars,
      subject: `[${moduleLabel}] İK Kayıt Bildirimi — Ref: {{reference_no}} | {{employee_name}}`,
      body: `İnsan Kaynakları Ekibi,

${summaryPlain}

Durum: Onaylandı / İşlem gerektiriyor

Personel özlük dosyası, bordro ve operasyon süreçlerinin kontrol edilmesi önerilir.${legal}

${corporateSignoff()}${KVKK_PLAIN}`,
      bodyHtml: wrapMailHtml(
        "İK Kayıt Bildirimi",
        summaryHtml + legalHtml + KVKK_HTML,
        "#6366f1"
      ),
    },
  ];
}

export function buildSimpleTemplates(
  module: string,
  _moduleLabel: string,
  templates: Omit<MailCatalogEntry, "module">[]
): MailCatalogEntry[] {
  return templates.map((t) => ({
    ...t,
    module,
    variables: uniqueVars(t.variables),
    body: t.body.includes("KVKK") ? t.body : t.body + `\n\n${corporateSignoff()}${KVKK_PLAIN}`,
    bodyHtml: t.bodyHtml.includes("KVKK")
      ? t.bodyHtml
      : t.bodyHtml.replace(
          /<tr><td style="background:#f8fafc/,
          `<tr><td style="padding:0 32px 16px">${KVKK_HTML}</td></tr><tr><td style="background:#f8fafc`
        ),
  }));
}

export { htmlBlock, KVKK_HTML, uniqueVars };
