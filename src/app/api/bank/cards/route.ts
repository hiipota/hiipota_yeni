import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notifyBankCardRegistered } from "@/lib/mail-studio/event-mail";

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

  const admins = await prisma.user.findMany({
    where: { tenantId, role: { in: ["COMPANY_ADMIN", "HR_ADMIN"] }, email: { not: null } },
    select: { email: true },
    take: 5,
  });
  for (const admin of admins) {
    if (admin.email) {
      void notifyBankCardRegistered(tenantId, admin.email, {
        cardId: card.id,
        cardHolderName,
        cardLast4: cardNumberLast4,
        expiryDate,
      });
    }
  }

  return NextResponse.json({ success: true, card });
}
