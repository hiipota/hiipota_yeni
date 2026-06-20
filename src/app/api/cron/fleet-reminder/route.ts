import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyCronAuth } from "@/lib/tenant-auth";
import { notifyFleetExpiryReminder } from "@/lib/mail-studio/event-mail";

export async function GET(req: NextRequest) {
  try {
    if (!verifyCronAuth(req)) {
      return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
    }

    const now = new Date();
    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(now.getDate() + 30);

    const criticalVehicles = await (prisma as any).vehicleDetail.findMany({
      where: {
        OR: [
          { insuranceExpiry: { lte: thirtyDaysLater, gte: now } },
          { inspectionExpiry: { lte: thirtyDaysLater, gte: now } },
          { kaskoExpiry: { lte: thirtyDaysLater, gte: now } },
          { riskLevel: "CRITICAL" },
        ],
      },
      include: { asset: { include: { tenant: true } } },
    });

    const results = [];

    for (const vehicle of criticalVehicles) {
      const admin = await prisma.user.findFirst({
        where: { tenantId: vehicle.asset.tenantId, role: "COMPANY_ADMIN" },
      });

      if (admin?.email) {
        let issue = "Genel Risk Tespiti";
        let dueDate = "Belirtilmedi";

        if (vehicle.insuranceExpiry && vehicle.insuranceExpiry <= thirtyDaysLater) {
          issue = "Trafik Sigortası Bitişi Yaklaşıyor";
          dueDate = vehicle.insuranceExpiry.toLocaleDateString("tr-TR");
        } else if (vehicle.inspectionExpiry && vehicle.inspectionExpiry <= thirtyDaysLater) {
          issue = "Muayene Tarihi Yaklaşıyor";
          dueDate = vehicle.inspectionExpiry.toLocaleDateString("tr-TR");
        }

        void notifyFleetExpiryReminder(vehicle.asset.tenantId, admin.email, {
          plate: vehicle.plate,
          issue,
          dueDate,
          riskLevel: vehicle.riskLevel,
        });
        results.push({ plate: vehicle.plate, sentTo: admin.email });
      }
    }

    return NextResponse.json({
      success: true,
      processed: criticalVehicles.length,
      notifications: results,
    });
  } catch (error: any) {
    console.error("Cron Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
