import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/bank/cards
 * Şirket kartlarını listeler.
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = isSuperAdmin ? req.nextUrl.searchParams.get("tenantId") : session.user.tenantId;

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;

  const cards = await prisma.corporateCard.findMany({
    where,
    include: {
      tenant: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ cards });
}

/**
 * POST /api/bank/cards
 * Yeni şirket kartı ekler.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { cardHolderName, cardNumberLast4, cardProvider, expiryDate, cardType } = body;
  const tenantId = session.user.role === "SUPER_ADMIN" ? body.tenantId : session.user.tenantId;

  if (!cardHolderName || !cardNumberLast4 || !cardProvider || !expiryDate || !tenantId) {
    return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
  }

  const card = await prisma.corporateCard.create({
    data: {
      tenantId,
      cardHolderName,
      cardNumberLast4,
      cardProvider,
      expiryDate,
      cardType: cardType ?? "CREDIT"
    }
  });

  return NextResponse.json({ success: true, card });
}
