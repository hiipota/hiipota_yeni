import { prisma } from "./prisma";
import { sendMail } from "./mailer";

export async function sendExpenseNotification(tenantId: string, type: string, replacements: Record<string, string>, to: string) {
  try {
    // 1. Fetch template (Tenant specific or Global fallback)
    const template = await (prisma as any).expenseMailTemplate.findFirst({
      where: {
        OR: [
          { tenantId: tenantId, type: type },
          { tenantId: null, type: type }
        ]
      },
      orderBy: { tenantId: 'desc' } // Tenant specific first
    });

    if (!template) {
        console.warn(`Template not found for type: ${type}`);
        return;
    }

    let subject = template.subject;
    let body = template.body;

    // 2. Perform replacements
    Object.entries(replacements).forEach(([key, value]) => {
      subject = subject.replace(new RegExp(`\\[${key}\\]`, 'g'), value);
      body = body.replace(new RegExp(`\\[${key}\\]`, 'g'), value);
    });

    // 3. Get Tenant SMTP Settings (if any)
    const tenant = await (prisma as any).tenant.findUnique({
      where: { id: tenantId },
      select: {
          smtpHost: true, smtpPort: true, smtpSecure: true, smtpUser: true, smtpPass: true, smtpFromName: true, smtpFromEmail: true
      }
    });

    const smtpSettings = tenant?.smtpHost ? {
        host: tenant.smtpHost,
        port: tenant.smtpPort,
        secure: tenant.smtpSecure,
        user: tenant.smtpUser,
        password: tenant.smtpPass,
        fromName: tenant.smtpFromName || "Hiipota Masraf",
        fromEmail: tenant.smtpFromEmail || "no-reply@hiipota.com"
    } : null;

    // 4. Send Mail
    await sendMail(to, subject, body, smtpSettings);

  } catch (err) {
    console.error("Expense notification error:", err);
  }
}
