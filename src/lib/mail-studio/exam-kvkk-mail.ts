/** Sınav KVKK onay maili — cihaz bilgisi ve aydınlatma metni HTML blokları */

export type ExamKvkkDeviceInfo = {
  platform?: string;
  screenWidth?: number;
  screenHeight?: number;
  windowWidth?: number;
  windowHeight?: number;
  cores?: number | string;
  memory?: number | string;
  timezone?: string;
  language?: string;
};

export function buildExamKvkkConsentBody(opts: {
  companyName: string;
  candidateName: string;
  candidateEmail: string;
  examTitle: string;
  ipAddress: string;
  consentDate: string;
  deviceInfo: ExamKvkkDeviceInfo;
}): string {
  const d = opts.deviceInfo;
  const screen =
    `${d.screenWidth || 0}x${d.screenHeight || 0} (Pencere: ${d.windowWidth || 0}x${d.windowHeight || 0})`;
  const memory = d.memory ? `${d.memory} GB` : "Bilinmiyor";

  return `
    <p>Sayın <strong>${esc(opts.candidateName)}</strong>,</p>
    <p><strong>${esc(opts.examTitle)}</strong> sınavına başlamadan önce güvenlik koşullarını ve Kişisel Verilerin Korunması Kanunu (KVKK) Aydınlatma Metni'ni okuyup onayladığınızı bildiririz.</p>

    <h3 style="color:#1e293b;margin-top:20px;font-size:14px;">Onaylanan Kişisel Bilgiler</h3>
    ${infoTable([
      ["Adı Soyadı", opts.candidateName],
      ["E-posta Adresi", opts.candidateEmail],
      ["IP Adresi", opts.ipAddress],
      ["Onay Tarihi", opts.consentDate],
      ["Veri Sorumlusu", opts.companyName],
    ])}

    <h3 style="color:#1e293b;margin-top:20px;font-size:14px;">Sınav Girişi Yapılan Cihaz ve Donanım Bilgileri</h3>
    <p style="font-size:12px;color:#64748b;margin-bottom:10px;">
      Aşağıdaki teknik donanım bilgileri, sınav güvenliğinin (kopya teşebbüsü, sanal makine kullanımı, uzaktan ekran paylaşımı vb.) ve sistem uyumluluğunun denetlenebilmesi amacıyla KVKK kapsamında kayıt altına alınmıştır.
    </p>
    ${infoTable([
      ["İşletim Sistemi", d.platform || "Bilinmiyor"],
      ["Ekran Çözünürlüğü", screen],
      ["İşlemci Çekirdek Sayısı", `${d.cores ?? "Bilinmiyor"} Çekirdek`],
      ["Cihaz Belleği (RAM)", memory],
      ["Saat Dilimi / Dil", `${d.timezone || "UTC"} / ${d.language || "tr-TR"}`],
    ])}

    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:15px;font-size:11px;color:#64748b;margin:20px 0;">
      <h4 style="margin-top:0;color:#475569;font-size:12px;">ONAYLANAN KVKK AYDINLATMA METNİ</h4>
      <p><strong>1. Veri Sorumlusu:</strong> Sınava katılım sağladığınız ${esc(opts.companyName)} tarafından kişisel verileriniz işlenmektedir.</p>
      <p><strong>2. Kişisel Verilerinizin İşlenme Amaçları:</strong> İşe alım süreçleri, aday değerlendirme, sınav güvenliğinin sağlanması, suiistimallerin ve kopya girişimlerinin önlenmesi amacıyla kişisel verileriniz ve cihaz donanım özellikleriniz işlenmektedir.</p>
      <p><strong>3. Veri Aktarımı:</strong> Verileriniz, hizmet sağlayıcılarımız (Hiipota) ve yetkili kurumlarla KVKK m. 8 ve 9 çerçevesinde paylaşılabilecektir.</p>
      <p><strong>4. Hukuki Sebep:</strong> Sözleşmenin kurulması/ifası ve veri sorumlusunun meşru menfaati kapsamında işlenmektedir.</p>
      <p><strong>5. Haklarınız:</strong> Kanun'un 11. maddesi kapsamında dilediğiniz zaman veri sorumlusuna başvurarak haklarınızı kullanabilirsiniz.</p>
      <p><em>Bu metnin tamamını sınav başlangıcında okuyup onaylamış bulunmaktasınız.</em></p>
    </div>

    <p style="font-size:11px;color:#94a3b8;line-height:1.5;font-style:italic;">
      <strong>Önemli Bilgilendirme ve Uyarı:</strong> Bu e-posta, gerçekleştirilen sınav katılımı ve KVKK onay işlemine istinaden otomatik olarak gönderilmiştir.
      Eğer bu sınav katılım işleminin veya yukarıda belirtilen kişisel bilgilerin tarafınıza ait olmadığını ya da hatalı olduğunu düşünüyorsanız,
      lütfen derhal <strong>hiipota@gmail.com</strong> adresine e-posta göndererek durumu bildiriniz ve bu e-postayı sisteminizden kalıcı olarak siliniz.
    </p>`;
}

function infoTable(rows: [string, string][]) {
  const tr = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #f1f5f9;font-weight:bold;width:35%;">${esc(label)}:</td><td style="padding:8px;border-bottom:1px solid #f1f5f9;">${esc(value)}</td></tr>`
    )
    .join("");
  return `<table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">${tr}</table>`;
}

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
