import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !session.user?.email) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = session.user.tenantId;

  // Fetch assets
  const assets = await prisma.asset.findMany({
    where: isSuperAdmin ? {} : { tenantId: tenantId! },
    include: {
      employee: { select: { firstName: true, lastName: true } },
      tenant: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  const userName = (session.user as any).name || session.user.email;

  const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; background-color: #f8fafc;">
      <div style="max-width: 800px; margin: 0 auto; background: white; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 40px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
        <div style="background: #1e293b; padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 900; letter-spacing: -0.5px;">ZİMMET LİSTESİ DÖKÜMÜ</h1>
          <p style="color: #94a3b8; margin: 10px 0 0; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 2px;">Hiipota Asset Management</p>
        </div>
        <div style="padding: 40px;">
          <p style="color: #475569; font-size: 16px; line-height: 1.6;">
            Merhaba <strong>${userName}</strong>,<br><br>
            Talebiniz üzerine hazırlanan güncel zimmet listesi aşağıdadır. Bu liste toplam <strong>${assets.length}</strong> adet varlık içermektedir.
          </p>
          <div style="margin-top: 30px; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0;">
            <table cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background: #f1f5f9;">
                  <th style="padding: 15px; font-size: 11px; font-weight: 900; color: #64748b; border-bottom: 2px solid #e2e8f0; text-transform: uppercase;">Kategori</th>
                  <th style="padding: 15px; font-size: 11px; font-weight: 900; color: #64748b; border-bottom: 2px solid #e2e8f0; text-transform: uppercase;">Varlık</th>
                  <th style="padding: 15px; font-size: 11px; font-weight: 900; color: #64748b; border-bottom: 2px solid #e2e8f0; text-transform: uppercase;">Seri No</th>
                  <th style="padding: 15px; font-size: 11px; font-weight: 900; color: #64748b; border-bottom: 2px solid #e2e8f0; text-transform: uppercase;">Durum</th>
                  <th style="padding: 15px; font-size: 11px; font-weight: 900; color: #64748b; border-bottom: 2px solid #e2e8f0; text-transform: uppercase;">Zimmetli</th>
                </tr>
              </thead>
              <tbody>
                ${assets.map((a, i) => `
                  <tr style="background: ${i % 2 === 1 ? '#f8fafc' : 'white'};">
                    <td style="padding: 15px; font-size: 13px; color: #64748b; border-bottom: 1px solid #f1f5f9;">${a.category}</td>
                    <td style="padding: 15px; font-size: 13px; color: #1e293b; font-weight: 700; border-bottom: 1px solid #f1f5f9;">${a.name}</td>
                    <td style="padding: 15px; font-size: 11px; color: #94a3b8; font-family: monospace; border-bottom: 1px solid #f1f5f9;">${a.serialNumber || '-'}</td>
                    <td style="padding: 15px; font-size: 11px; font-weight: 800; color: ${a.status === 'ASSIGNED' ? '#4f46e5' : '#10b981'}; border-bottom: 1px solid #f1f5f9;">${a.status}</td>
                    <td style="padding: 15px; font-size: 13px; color: #475569; border-bottom: 1px solid #f1f5f9;">${a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : '<span style="color: #94a3b8; font-style: italic;">Envanter</span>'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <p style="color: #94a3b8; font-size: 12px; margin-top: 30px; font-style: italic; text-align: center;">
            * Bu rapor ${new Date().toLocaleString('tr-TR')} tarihinde oluşturulmuştur.
          </p>
        </div>
        <div style="background: #f1f5f9; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="color: #94a3b8; font-size: 10px; margin: 0; font-weight: 700; text-transform: uppercase; letter-spacing: 1px;">Hiipota Cloud Asset Management © ${new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  `;

  try {
    await sendMail(session.user.email, "Zimmet Listesi Dökümü", html);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Email send error:", e);
    return NextResponse.json({ error: "Email gönderilemedi" }, { status: 500 });
  }
}
