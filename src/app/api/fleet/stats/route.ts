import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isSuperAdmin, resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok && !isSuperAdmin(session)) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.ok ? scope.tenantId : null;

    if (!tenantId) {
      return NextResponse.json({
        summary: { totalVehicles: 0, criticalVehicles: 0, totalRisk: 0 },
        chartData: { pie: [] },
        riskReport: { expiring: [], missing: [], financial: [], smartRecommendation: "Lütfen bir şirket seçiniz." },
        vehicles: []
      });
    }

    const [totalVehicles, vehicles, riskData] = await Promise.all([
      prisma.asset.count({ where: { tenantId, vehicleDetail: { isNot: null } } }),
      prisma.asset.findMany({
        where: { tenantId, vehicleDetail: { isNot: null } },
        include: { 
          vehicleDetail: true,
          employee: { select: { firstName: true, lastName: true } }
        },
        take: 10,
        orderBy: { updatedAt: "desc" }
      }),
      prisma.vehicleDetail.findMany({
        where: { asset: { tenantId } },
        select: {
          plate: true,
          riskLevel: true,
          delayedAmount: true,
          insuranceEnd: true,
          inspectionEnd: true,
          kaskoStatus: true,
          penaltyAmount: true,
          nextServiceDate: true,
        }
      })
    ]);

    const criticalVehicles = riskData.filter((v: any) => v.riskLevel === "CRITICAL").length;
    const totalRisk = riskData.reduce((sum: number, v: any) => sum + (v.delayedAmount || 0), 0);

    // Risk Analysis Logic
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const expiring = riskData
      .filter((v: any) => 
        (v.insuranceEnd && new Date(v.insuranceEnd) < thirtyDaysLater) || 
        (v.inspectionEnd && new Date(v.inspectionEnd) < thirtyDaysLater) ||
        (v.nextServiceDate && new Date(v.nextServiceDate) < thirtyDaysLater)
      )
      .map((v: any) => ({
        plate: v.plate,
        detail: v.insuranceEnd && new Date(v.insuranceEnd) < thirtyDaysLater 
          ? `Sigorta: ${Math.ceil((new Date(v.insuranceEnd).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} Gün`
          : v.inspectionEnd && new Date(v.inspectionEnd) < thirtyDaysLater
          ? `Muayene: ${Math.ceil((new Date(v.inspectionEnd).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} Gün`
          : `Servis: ${Math.ceil((new Date(v.nextServiceDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))} Gün`
      }))
      .slice(0, 4);

    const missing = riskData
      .filter((v: any) => v.kaskoStatus === "YOK" || v.kaskoStatus === "BİLİNMİYOR")
      .map((v: any) => ({ plate: v.plate, detail: "Kasko Poliçesi Eksik" }))
      .slice(0, 2);

    const financial = riskData
      .filter((v: any) => v.delayedAmount > 0 || v.penaltyAmount > 0)
      .map((v: any) => ({ 
        plate: v.plate, 
        detail: v.delayedAmount > 0 ? `${v.delayedAmount.toLocaleString()} ₺ Gecikmiş Borç` : `${v.penaltyAmount.toLocaleString()} ₺ Ceza` 
      }))
      .slice(0, 2);

    const statusCounts = {
      UYUMLU: riskData.filter((v: any) => v.riskLevel === "LOW").length,
      RİSKLİ: riskData.filter((v: any) => v.riskLevel === "MEDIUM").length,
      UYUMSUZ: criticalVehicles
    };

    const smartRecommendation = expiring.length > 0 
      ? `${expiring[0].plate} plakalı aracın vadesine çok az kaldı, aksiyon alınması önerilir.`
      : missing.length > 0
      ? `${missing[0].plate} plakalı aracın kasko poliçesi eksik görünüyor.`
      : financial.length > 0
      ? `Finansal risk taşıyan ${financial.length} araç için ödeme planı kontrol edilmeli.`
      : "Şu an için filonuzda kritik bir risk bulunmamaktadır.";

    return NextResponse.json({
      summary: {
        totalVehicles,
        criticalVehicles,
        totalRisk,
      },
      chartData: {
        pie: [
          { name: "Uyumlu", value: statusCounts.UYUMLU, color: "#10b981" },
          { name: "Riskli", value: statusCounts.RİSKLİ, color: "#f59e0b" },
          { name: "Uyumsuz", value: statusCounts.UYUMSUZ, color: "#ef4444" }
        ]
      },
      riskReport: {
        expiring,
        missing,
        financial,
        smartRecommendation
      },
      vehicles
    });

  } catch (error: any) {
    console.error("Fleet Stats Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
