/**
 * Mail Kütüphanesi - Optimizasyon Edildi
 * 1. Merkezi şablon yapısı (renderBaseLayout) eklendi.
 * 2. Ortak stiller sabitlendi.
 * 3. Gereksiz kod tekrarları temizlendi.
 */

// Tip tanımlamalarını ayrı tutmak isterseniz tutabilirsiniz ancak burada inline kalabilirler
export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  fromName: string;
  fromEmail: string;
}

export interface MailSendResult {
  success: boolean;
  simulated?: boolean;
  simulatedSubject?: string;
  simulatedBody?: string;
  error?: string;
}

const DEV_MODE = process.env.DEV_SIMULATION === "true" || process.env.NODE_ENV === "development";

// ── Ortak Stiller ──────────────────────────────────────────────────────────
const STYLES = {
  body: "margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;",
  container: "background:#f1f5f9;padding:40px 0;",
  card: "background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);",
  header: "background:linear-gradient(135deg,#2563eb,#4f46e5);padding:32px 40px;text-align:center;",
  footer: "background:#f8fafc;padding:24px 40px;border-top:1px solid #e2e8f0;text-align:center;",
  button: "display:inline-block;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:10px;font-weight:600;font-size:15px;",
  text: "color:#475569;line-height:1.7;margin:0 0 24px;",
  title: "color:#1e293b;font-size:22px;margin:0 0 16px;",
  warning: "background:#fef3c7;border:1px solid #fcd34d;border-radius:10px;padding:16px;margin:24px 0;color:#92400e;font-size:14px;"
};

// ── Merkezi Düzen (Base Layout) ──────────────────────────────────────────────
function renderBaseLayout(content: string, headerColor?: string): string {
  const currentYear = new Date().getFullYear();
  const headerStyle = headerColor ? `${STYLES.header}background:${headerColor};` : STYLES.header;

  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="${STYLES.body}">
  <table width="100%" cellpadding="0" cellspacing="0" style="${STYLES.container}">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="${STYLES.card}">
        <tr><td style="${headerStyle}">
          <h1 style="color:#ffffff;margin:0;font-size:28px;font-weight:700;letter-spacing:-0.5px;">Hiipota</h1>
          <p style="color:#bfdbfe;margin:8px 0 0;font-size:14px;">Yönetim Destek Sistemi</p>
        </td></tr>
        <tr><td style="padding:40px;">${content}</td></tr>
        <tr><td style="${STYLES.footer}">
          <p style="color:#94a3b8;font-size:12px;margin:0;">
            Hiipota Yönetim Destek Sistemi © ${currentYear} — Tüm hakları saklıdır.<br>
            Bu mail otomatik olarak gönderilmiştir, lütfen yanıtlamayınız.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export async function sendMail(
  to: string,
  subject: string,
  htmlBody: string,
  settings?: SmtpSettings | null,
  cc?: string
): Promise<MailSendResult> {
  if (DEV_MODE || !settings?.host) {
    console.log("📧 [MAIL SİMÜLASYON]", { to, subject });
    return { success: true, simulated: true, simulatedSubject: subject, simulatedBody: htmlBody };
  }

  try {
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      auth: { user: settings.user, pass: settings.password },
    });

    await transporter.sendMail({
      from: `"${settings.fromName}" <${settings.fromEmail}>`,
      to,
      cc,
      subject,
      html: htmlBody,
    });

    return { success: true };
  } catch (error: any) {
    console.error("Mail gönderim hatası:", error);
    return { success: false, error: error.message };
  }
}

/** SMTP bağlantısını doğrular (mail göndermeden). */
export async function verifySmtpSettings(
  settings?: SmtpSettings | null
): Promise<MailSendResult> {
  if (!settings?.host) {
    return { success: false, error: "SMTP sunucu adresi tanımlı değil" };
  }

  if (DEV_MODE) {
    console.log("📧 [SMTP TEST SİMÜLASYON]", settings.host);
    return { success: true, simulated: true };
  }

  try {
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      auth: { user: settings.user, pass: settings.password },
    });
    await transporter.verify();
    return { success: true };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Bağlantı hatası";
    return { success: false, error: message };
  }
}

// ── Mail Şablonları ──────────────────────────────────────────────────────────

export function passwordResetTemplate(resetUrl: string, userName: string): string {
  return renderBaseLayout(`
    <h2 style="${STYLES.title}">Şifre Sıfırlama Talebi</h2>
    <p style="${STYLES.text}">
      Merhaba <strong>${userName}</strong>,<br><br>
      Hiipota hesabınız için şifre sıfırlama talebinde bulundunuz. Aşağıdaki butona tıklayarak yeni şifrenizi belirleyebilirsiniz.
    </p>
    <div style="text-align:center;margin:32px 0;">
      <a href="${resetUrl}" style="${STYLES.button}">Şifremi Sıfırla</a>
    </div>
    <div style="${STYLES.warning}">
      ⚠️ Bu link <strong>1 saat</strong> geçerlidir. Talep sizin tarafınızdan yapılmadıysa bu maili dikkate almayınız.
    </div>
    <p style="color:#94a3b8;font-size:13px;margin:0;">
      Link çalışmıyorsa bu adresi tarayıcınıza kopyalayın:<br>
      <span style="color:#2563eb;word-break:break-all;">${resetUrl}</span>
    </p>
  `);
}

export function twoFactorTemplate(code: string, expiryMinutes: number): string {
  return renderBaseLayout(`
    <div style="text-align:center;">
      <h2 style="${STYLES.title}">Giriş Doğrulama Kodu</h2>
      <p style="${STYLES.text}">Tek kullanımlık giriş doğrulama kodunuz:</p>
      <div style="background:#f0f9ff;border:2px dashed #60a5fa;border-radius:16px;padding:24px;margin:0 auto;max-width:200px;">
        <span style="font-size:42px;font-weight:900;letter-spacing:12px;color:#1d4ed8;font-family:monospace;">${code}</span>
      </div>
      <p style="color:#64748b;font-size:14px;margin:24px 0 0;">Bu kod <strong>${expiryMinutes} dakika</strong> geçerlidir.</p>
    </div>
  `);
}

export function sendPasswordTemplate(userName: string, tempPassword: string, loginUrl: string): string {
  return renderBaseLayout(`
    <h2 style="${STYLES.title}">Hesap Erişim Bilgileriniz</h2>
    <p style="${STYLES.text}">
      Merhaba <strong>${userName}</strong>,<br><br>
      Hiipota hesabınıza giriş için geçici şifreniz aşağıdadır. Güvenliğiniz için ilk girişte şifrenizi mutlaka değiştirin.
    </p>
    <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:20px;margin:24px 0;">
      <p style="margin:0 0 8px;color:#166534;font-size:13px;font-weight:600;">GEÇİCİ ŞİFRENİZ</p>
      <p style="margin:0;font-size:28px;font-weight:900;font-family:monospace;color:#15803d;letter-spacing:4px;">${tempPassword}</p>
    </div>
    <div style="text-align:center;margin:24px 0;">
      <a href="${loginUrl}" style="${STYLES.button}background:linear-gradient(135deg,#059669,#0d9488);">Giriş Yap</a>
    </div>
    <div style="${STYLES.warning}">
      ⚠️ Bu bilgileri kimseyle paylaşmayın. Sistem yöneticisi sizden şifrenizi asla istemez.
    </div>
  `, "linear-gradient(135deg,#059669,#0d9488)");
}

export function assetAssignmentTemplate(assetName: string, userName: string, date: string, condition: string): string {
  return renderBaseLayout(`
    <p style="${STYLES.text}">
      Merhaba <strong>${userName}</strong>,<br><br>
      Aşağıdaki cihaz ${date} tarihinde tarafınıza zimmetlenmiştir.
    </p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:20px;padding:24px;">
      <p style="color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 8px;">Cihaz Bilgisi</p>
      <p style="color:#1e293b;font-size:18px;font-weight:800;margin:0 0 20px;">${assetName}</p>
      <p style="color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 4px;">Cihaz Durumu</p>
      <p style="color:#475569;font-size:14px;line-height:1.5;margin:0;">${condition || 'Belirtilmedi'}</p>
    </div>
    <p style="color:#64748b;font-size:14px;margin-top:24px;font-style:italic;">* Bu zimmet kaydı sistem üzerinden otomatik oluşturulmuştur.</p>
  `, "linear-gradient(135deg,#4f46e5,#6366f1)");
}

export function assetPertTemplate(assetName: string, reason: string, date: string, companyName: string): string {
  return renderBaseLayout(`
    <p style="${STYLES.text}">
      <strong>${companyName}</strong> bünyesindeki bir cihaz ${date} tarihinde pert (hurda) statüsüne ayrılmıştır.
    </p>
    <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:20px;padding:24px;">
      <p style="color:#be123c;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 8px;">Pert Edilen Cihaz</p>
      <p style="color:#1e293b;font-size:18px;font-weight:800;margin:0 0 20px;">${assetName}</p>
      <p style="color:#be123c;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 4px;">Pert Nedeni</p>
      <div style="background:#ffffff;padding:12px;border-radius:12px;border:1px solid #fecdd3;color:#475569;font-size:14px;">${reason}</div>
    </div>
  `, "linear-gradient(135deg,#e11d48,#f43f5e)");
}

export function assetListEmailTemplate(userName: string, assets: {name: string, category: string, serialNumber: string}[], title: string): string {
  const rows = assets.map(a => `
    <tr>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:14px;">${a.category}</td>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#1e293b;font-size:14px;font-weight:700;">${a.name}</td>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:14px;font-family:monospace;">${a.serialNumber || '-'}</td>
    </tr>
  `).join('');

  return renderBaseLayout(`
    <h2 style="${STYLES.title}">${title}</h2>
    <p style="${STYLES.text}">Merhaba <strong>${userName}</strong>,<br>Üzerinizdeki güncel zimmet listesi aşağıdadır:</p>
    <table width="100%" style="border-collapse:collapse;margin-top:20px;">
      <thead><tr style="background:#f1f5f9;">
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Kategori</th>
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Cihaz Adı</th>
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Seri No</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `, "linear-gradient(135deg,#0f172a,#1e293b)");
}

export function fleetReminderTemplate(plate: string, issue: string, dueDate: string, riskLevel: string): string {
  const color = riskLevel === "CRITICAL" ? "#e11d48" : "#f59e0b";
  return renderBaseLayout(`
    <p style="${STYLES.text}">Aşağıdaki araç için sistem tarafından <strong>${riskLevel === "CRITICAL" ? "KRİTİK" : "ÖNEMLİ"}</strong> bir risk tespit edilmiştir.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:20px;padding:24px;">
      <p style="color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 8px;">Plaka</p>
      <p style="color:#1e293b;font-size:22px;font-weight:900;margin:0 0 20px;">${plate}</p>
      <p style="color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 4px;">Tespit Edilen Sorun</p>
      <p style="color:${color};font-size:16px;font-weight:800;margin:0 0 20px;">${issue}</p>
      <p style="color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;margin:0 0 4px;">Son Geçerlilik</p>
      <p style="color:#1e293b;font-size:16px;font-weight:700;margin:0;">${dueDate}</p>
    </div>
  `, color);
}

export function inactiveUsersTemplate(users: {name: string, tenant: string, lastSeen: string}[]): string {
  const rows = users.map(u => `
    <tr>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:14px;">${u.tenant}</td>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#1e293b;font-size:14px;font-weight:700;">${u.name}</td>
      <td style="padding:16px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:14px;">${u.lastSeen}</td>
    </tr>
  `).join('');

  return renderBaseLayout(`
    <p style="${STYLES.text}">Aşağıdaki kullanıcılar 10 dakikadır sistemde işlem yapmamaktadır:</p>
    <table width="100%" style="border-collapse:collapse;margin-top:20px;">
      <thead><tr style="background:#f1f5f9;">
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Şirket</th>
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Kullanıcı</th>
        <th style="padding:12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;text-transform:uppercase;">Son Görülme</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `, "linear-gradient(135deg,#ef4444,#b91c1c)");
}

export function auditLogExportTemplate(userName: string, logs: any[]): string {
  const rows = logs.map(l => `
    <tr>
      <td style="padding:8px; border:1px solid #e2e8f0; font-size:12px; color:#475569;">${new Date(l.createdAt).toLocaleString("tr-TR")}</td>
      <td style="padding:8px; border:1px solid #e2e8f0; font-size:12px; font-weight:bold; color:#1e293b;">${l.user?.username || 'Sistem'}</td>
      <td style="padding:8px; border:1px solid #e2e8f0; font-size:12px; color:#4f46e5; font-weight:bold;">${l.type}</td>
      <td style="padding:8px; border:1px solid #e2e8f0; font-size:12px; color:#64748b;">${l.tenant?.name || '-'}</td>
      <td style="padding:8px; border:1px solid #e2e8f0; font-size:12px; color:#334155;">${l.content}</td>
    </tr>
  `).join('');

  return renderBaseLayout(`
    <h2 style="${STYLES.title}">Denetim Günlükleri Raporu</h2>
    <p style="${STYLES.text}">Sayın ${userName}, talebiniz üzerine hazırlanan ve sistemden temizlenen günlük kayıtları aşağıdadır.</p>
    <table style="width:100%; border-collapse: collapse; margin-bottom:30px;">
      <thead><tr style="background:#f1f5f9;">
        <th style="padding:12px; border:1px solid #e2e8f0; text-align:left; font-size:11px; text-transform:uppercase; color:#64748b;">Tarih</th>
        <th style="padding:12px; border:1px solid #e2e8f0; text-align:left; font-size:11px; text-transform:uppercase; color:#64748b;">Kullanıcı</th>
        <th style="padding:12px; border:1px solid #e2e8f0; text-align:left; font-size:11px; text-transform:uppercase; color:#64748b;">İşlem</th>
        <th style="padding:12px; border:1px solid #e2e8f0; text-align:left; font-size:11px; text-transform:uppercase; color:#64748b;">Şirket</th>
        <th style="padding:12px; border:1px solid #e2e8f0; text-align:left; font-size:11px; text-transform:uppercase; color:#64748b;">Detay</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `);
}

// SMS şablonu düz metin olduğu için renderBaseLayout kullanmıyor
export function passwordChangedSmsTemplate(userName: string, ipAddress?: string): string {
  const date = new Date().toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
  return `Hiipota: Sayın ${userName}, ${date} tarihinde Hiipota hesabınızın şifresi değiştirildi. İşlem siz tarafından yapılmadıysa derhal şirket IT departmanınızla veya sistem yöneticinizle iletişime geçin.${ipAddress ? ` (IP: ${ipAddress})` : ""}`;
}

