import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendMail, fleetReminderTemplate } from "@/lib/mailer";

export async function GET(req: NextRequest) {
  try {
    // Cron güvenliği için API Key kontrolü yapılabilir (İsteğe bağlı)
    // const authHeader = req.headers.get('authorization');
    // if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) return new Response('Unauthorized', { status: 401 });

    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);

    // 1. Kritik tarihleri yaklaşan araçları bul (Muayene, Sigorta, Kasko)
    const criticalVehicles = await (prisma as any).vehicleDetail.findMany({
      where: {
        OR: [
          { insuranceExpiry: { lte: thirtyDaysLater, gte: now } },
          { inspectionExpiry: { lte: thirtyDaysLater, gte: now } },
          { kaskoExpiry: { lte: thirtyDaysLater, gte: now } },
          { riskLevel: "CRITICAL" }
        ]
      },
      include: { asset: { include: { tenant: true } } }
    });

    const results = [];

    for (const vehicle of criticalVehicles) {
      // Her şirket için ilgili admin/filo yöneticisini bul (örnek: şirketteki ilk admin)
      const admin = await prisma.user.findFirst({
        where: { tenantId: vehicle.asset.tenantId, role: "COMPANY_ADMIN" }
      });

      if (admin && admin.email) {
        let issue = "Genel Risk Tespiti";
        let dueDate = "Belirtilmedi";

        if (vehicle.insuranceExpiry && vehicle.insuranceExpiry <= thirtyDaysLater) {
          issue = "Trafik Sigortası Bitişi Yaklaşıyor";
          dueDate = vehicle.insuranceExpiry.toLocaleDateString('tr-TR');
        } else if (vehicle.inspectionExpiry && vehicle.inspectionExpiry <= thirtyDaysLater) {
          issue = "Muayene Tarihi Yaklaşıyor";
          dueDate = vehicle.inspectionExpiry.toLocaleDateString('tr-TR');
        }

        const html = fleetReminderTemplate(
          vehicle.plate,
          issue,
          dueDate,
          vehicle.riskLevel
        );

        await sendMail(admin.email, `FİLO UYARISI: ${vehicle.plate}`, html);
        results.push({ plate: vehicle.plate, sentTo: admin.email });
      }
    }

    return NextResponse.json({ 
      success: true, 
      processed: criticalVehicles.length,
      notifications: results 
    });

  } catch (error: any) {
    console.error("Cron Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
