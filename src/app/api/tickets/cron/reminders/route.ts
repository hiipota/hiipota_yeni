import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    // 1. Get all tenants to find reminder settings
    const tenants = await prisma.tenant.findMany({
      select: { id: true, settingsJson: true }
    });

    let totalNotifications = 0;

    for (const tenant of tenants) {
      let settings: any = {};
      try { settings = JSON.parse(tenant.settingsJson || "{}"); } catch(e) {}
      
      const ticketSettings = settings.ticketModuleSettings || {};
      const reminderHours = parseInt(ticketSettings.reminderHours) || 24;

      // 2. Find open tickets for this tenant that haven't been updated for X hours
      const cutoff = new Date(Date.now() - reminderHours * 60 * 60 * 1000);

      // @ts-ignore
      const overdueTickets = await prisma.ticket.findMany({
        where: {
          tenantId: tenant.id,
          status: { in: ["OPEN", "IN_PROGRESS"] },
          updatedAt: { lte: cutoff },
          // Don't spam: check if we already sent a reminder in the last 24h? 
          // For simplicity, we just send it if updated earlier than cutoff.
        }
      });

      for (const ticket of overdueTickets) {
        const recipients = [ticket.assigneeId, ticket.approverId].filter(Boolean) as string[];
        
        for (const userId of recipients) {
          // Create reminder notification
          await prisma.notification.create({
            data: {
              userId,
              title: "⏰ Talep Hatırlatıcı",
              content: `"${ticket.subject}" başlıklı talep ${reminderHours} saattir işlem bekliyor.`,
              type: "WARNING",
              link: `/panel/tickets/${ticket.id}`
            }
          });
          totalNotifications++;
        }
        
        // Update ticket to prevent immediate re-triggering in the next cron run
        // @ts-ignore
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { updatedAt: new Date() }
        });
      }
    }

    return NextResponse.json({ success: true, notificationsSent: totalNotifications });
  } catch (error) {
    console.error("[CRON /api/tickets/cron/reminders]", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
