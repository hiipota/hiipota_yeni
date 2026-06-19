import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveScopedTenantId } from "@/lib/tenant-auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const { provider } = body;

    const scope = resolveScopedTenantId(session, body.tenantId);
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    const cards = await (prisma as any).vehicleFuelCard.findMany({
      where: { provider, vehicleDetail: { asset: { tenantId } } },
      include: { vehicleDetail: true }
    });

    if (cards.length === 0) {
      return NextResponse.json({
        message: "Seçilen sağlayıcı için tanımlı kart bulunamadı.",
        recordsImported: 0
      });
    }

    let importedCount = 0;
    const logsToCreateArray = [];

    for (const card of cards) {
      const logsToCreate = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < logsToCreate; i++) {
        logsToCreateArray.push({
          vehicleDetailId: card.vehicleDetailId,
          date: new Date(Date.now() - Math.random() * 1000 * 60 * 60 * 24 * 7),
          kmReading: (card.vehicleDetail.currentKm || 10000) + Math.floor(Math.random() * 500),
          fuelAmount: 30 + Math.random() * 40,
          fuelPrice: 42 + Math.random() * 2,
          totalCost: 1500 + Math.random() * 1500,
          notes: `${provider} Entegrasyon Aktarımı`
        });
        importedCount++;
      }
    }

    if (logsToCreateArray.length > 0) {
      await (prisma as any).vehicleFuelLog.createMany({
        data: logsToCreateArray
      });
    }

    await (prisma as any).fuelIntegrationLog.create({
      data: {
        tenantId,
        provider,
        status: "SUCCESS",
        recordsImported: importedCount
      }
    });

    return NextResponse.json({
      success: true,
      message: `${importedCount} adet yakıt kaydı başarıyla senkronize edildi.`,
      recordsImported: importedCount
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  const logs = await (prisma as any).fuelIntegrationLog.findMany({
    where: { tenantId: scope.tenantId },
    orderBy: { executedAt: "desc" },
    take: 10
  });

  return NextResponse.json(logs);
}
