import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { type } = body; // "email"

    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: true
          }
        },
        agendaItems: true,
        notes: {
          include: {
            assignee: true
          }
        }
      }
    });

    if (!meeting) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    if (type === "email") {
      // Build summary email html content
      const decisions = meeting.notes.filter(n => n.category === "DECISION");
      const actions = meeting.notes.filter(n => n.category === "ACTION");
      const risks = meeting.notes.filter(n => n.category === "RISK");
      const others = meeting.notes.filter(n => n.category !== "DECISION" && n.category !== "ACTION" && n.category !== "RISK");

      let html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color:#ffffff;">
          <h2 style="color: #4f46e5; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; text-transform: uppercase; font-weight: 900; font-style: italic;">
            Toplantı Özeti: ${meeting.title}
          </h2>
          <p><strong>Tarih:</strong> ${new Date(meeting.startTime).toLocaleString("tr-TR")}</p>
          <p><strong>Toplantı Amacı:</strong> ${meeting.purpose}</p>
          
          <h3 style="color:#1e293b; margin-top:24px; border-bottom: 1px solid #f1f5f9;">Gündem Maddeleri</h3>
          <ul>
            ${meeting.agendaItems.map(a => `<li>${a.title} ${a.completed ? '(Tamamlandı)' : ''}</li>`).join('')}
          </ul>

          ${decisions.length > 0 ? `
            <h3 style="color:#059669; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Alınan Kararlar</h3>
            <table style="width:100%; border-collapse: collapse;">
              ${decisions.map(d => `
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 8px 0;"><strong>${d.title || 'Karar'}:</strong> ${d.content}</td>
                </tr>
              `).join('')}
            </table>
          ` : ''}

          ${actions.length > 0 ? `
            <h3 style="color:#2563eb; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Oluşturulan Aksiyonlar</h3>
            <table style="width:100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color:#f8fafc;">
                  <th style="padding:8px; border:1px solid #e2e8f0;">Aksiyon</th>
                  <th style="padding:8px; border:1px solid #e2e8f0;">Sorumlu</th>
                  <th style="padding:8px; border:1px solid #e2e8f0;">Son Tarih</th>
                </tr>
              </thead>
              <tbody>
                ${actions.map(a => `
                  <tr>
                    <td style="padding:8px; border:1px solid #e2e8f0;">${a.content}</td>
                    <td style="padding:8px; border:1px solid #e2e8f0;">${a.assignee ? `${a.assignee.firstName} ${a.assignee.lastName}` : 'Atanmamış'}</td>
                    <td style="padding:8px; border:1px solid #e2e8f0;">${a.deadline ? new Date(a.deadline).toLocaleDateString("tr-TR") : '-'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : ''}

          ${risks.length > 0 ? `
            <h3 style="color:#dc2626; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Kritik Riskler ve Engeller</h3>
            <ul>
              ${risks.map(r => `<li><strong>${r.title || 'Risk/Engel'}:</strong> ${r.content} ${r.flag ? `[${r.flag}]` : ''}</li>`).join('')}
            </ul>
          ` : ''}

          ${others.length > 0 ? `
            <h3 style="color:#475569; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Toplantı Notları</h3>
            <ul>
              ${others.map(o => `<li><strong>[${o.category}]:</strong> ${o.content}</li>`).join('')}
            </ul>
          ` : ''}
          
          <div style="margin-top:30px; padding-top:20px; border-top:1px solid #e2e8f0; font-size:11px; color:#64748b; text-align:center; font-style:italic;">
            Bu e-posta Hiipota Toplantı Yönetim Sistemi tarafından otomatik olarak gönderilmiştir.
          </div>
        </div>
      `;

      // Get email list of all participants
      const emails = meeting.participants
        .map(p => p.user.email)
        .filter(Boolean) as string[];

      if (emails.length === 0) {
        return NextResponse.json({ error: "E-posta gönderilecek katılımcı bulunamadı." }, { status: 400 });
      }

      // Send to all emails
      for (const email of emails) {
        await sendMail(
          email,
          `Toplantı Özeti: ${meeting.title}`,
          html,
          meeting.tenantId
        );
      }

      // Audit Log
      await prisma.meetingAuditLog.create({
        data: {
          meetingId: id,
          userId: session.user.id,
          action: "EXPORT_MAIL",
          details: `Toplantı özeti ${emails.length} katılımcıya e-posta ile gönderildi.`,
        }
      });

      return NextResponse.json({ success: true, count: emails.length });
    }

    return NextResponse.json({ error: "Unsupported export type" }, { status: 400 });
  } catch (error: any) {
    console.error("Export error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
