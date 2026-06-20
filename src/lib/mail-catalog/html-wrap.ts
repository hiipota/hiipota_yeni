/** HTML mail gövdesi için basit kurumsal sarmalayıcı */

export function wrapMailHtml(title: string, innerHtml: string, accent = "#4f46e5"): string {
  const year = new Date().getFullYear();
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 0;">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
<tr><td style="background:linear-gradient(135deg,${accent},#6366f1);padding:28px 32px;text-align:center;">
<h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">${title}</h1>
</td></tr>
<tr><td style="padding:32px;color:#334155;font-size:15px;line-height:1.7;">${innerHtml}</td></tr>
<tr><td style="background:#f8fafc;padding:20px 32px;border-top:1px solid #e2e8f0;text-align:center;">
<p style="color:#94a3b8;font-size:12px;margin:0;">İnsan Kaynakları Bildirimi © ${year}</p>
</td></tr>
</table></td></tr></table></body></html>`;
}

export function mailButton(href: string, label: string): string {
  return `<p style="text-align:center;margin:28px 0;"><a href="${href}" style="display:inline-block;background:linear-gradient(135deg,#2563eb,#4f46e5);color:#fff;text-decoration:none;padding:14px 28px;border-radius:10px;font-weight:600;font-size:15px;">${label}</a></p>`;
}

export function mailNotice(text: string, tone: "info" | "warn" = "info"): string {
  const bg = tone === "warn" ? "#fef3c7" : "#eef2ff";
  const border = tone === "warn" ? "#fcd34d" : "#c7d2fe";
  const color = tone === "warn" ? "#92400e" : "#3730a3";
  return `<div style="background:${bg};border:1px solid ${border};border-radius:10px;padding:14px 16px;margin:16px 0;color:${color};font-size:14px;">${text}</div>`;
}
