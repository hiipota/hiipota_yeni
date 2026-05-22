import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const rules = await prisma.leaveEntitlementRule.findMany({
      where: { tenantId: session.user.tenantId! },
      orderBy: { minYearsService: "asc" }
    });

    return NextResponse.json({ rules });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const { minYearsService, maxYearsService, daysEntitled, minAgeForBonus, bonusDays } = await req.json();

    const rule = await prisma.leaveEntitlementRule.create({
      data: {
        tenantId: session.user.tenantId!,
        minYearsService,
        maxYearsService,
        daysEntitled,
        minAgeForBonus,
        bonusDays: bonusDays || 0
      }
    });

    return NextResponse.json({ rule });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
