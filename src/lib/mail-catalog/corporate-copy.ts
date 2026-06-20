/** Kurumsal mail metin parçaları — tüm kataloglar tarafından paylaşılır */

export const KVKK_PLAIN = `
---
KİŞİSEL VERİLERİN KORUNMASI VE GİZLİLİK
Bu e-posta {{company_name}} tarafından yalnızca alıcısına, ilgili iş sürecinin yürütülmesi amacıyla gönderilmiştir. İçerik gizlidir; yetkisiz üçüncü kişilerle paylaşılmamalıdır.

6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca kişisel verileriniz; iş sözleşmesinin kurulması ve ifası, meşru menfaat ve hukuki yükümlülükler kapsamında işlenmektedir. Aydınlatma metnine {{kvkk_url}} adresinden ulaşabilir; haklarınızı kullanmak için {{hr_email}} adresine başvurabilirsiniz.

4857 sayılı İş Kanunu ve ilgili yönetmelikler çerçevesinde yürütülen İK süreçlerine ilişkin bu bildirim otomatik oluşturulmuştur. Lütfen bu mesajı yanıtlamayınız. İletişim: {{hr_email}} | {{hr_phone}}`;

export function corporateSignoff(): string {
  return `Saygılarımızla,
{{company_name}}
İnsan Kaynakları Direktörlüğü`;
}

export function requestSummaryBlock(lines: string[]): string {
  return ["TALEP ÖZETİ", "─────────────", ...lines].join("\n");
}

export function htmlSummaryTable(rows: [string, string][]): string {
  const tr = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;color:#64748b;font-size:13px;border-bottom:1px solid #e2e8f0;">${k}</td><td style="padding:8px 12px;font-weight:600;font-size:13px;border-bottom:1px solid #e2e8f0;">${v}</td></tr>`
    )
    .join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:10px;margin:16px 0;border:1px solid #e2e8f0;">${tr}</table>`;
}
