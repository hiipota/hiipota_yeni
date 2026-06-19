import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    const cards = await (prisma as any).vehicleFuelCard.findMany({
      where: { vehicleDetail: { asset: { tenantId } } },
      include: { vehicleDetail: { select: { plate: true } } }
    });

    return NextResponse.json(cards);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const { vehicleDetailId, provider, cardNumber, expiryDate } = body;

    const card = await (prisma as any).vehicleFuelCard.create({
      data: {
        vehicleDetailId,
        provider,
        cardNumber,
        expiryDate: expiryDate ? new Date(expiryDate) : null
      }
    });

    return NextResponse.json(card);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
