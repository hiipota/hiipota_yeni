import { prisma } from "@/lib/prisma";

export async function notifySlack(tenantId: string, message: string) {
  try {
    const t = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!t || !t.settingsJson) return;
    let s: any = {};
    try { s = JSON.parse(t.settingsJson); } catch(e){}
    if (!s.slackWebhook) return;

    await fetch(s.slackWebhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: message })
    });
  } catch(e) {
    console.error("Slack webhook error", e);
  }
}
