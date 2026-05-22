import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addYears, startOfYear, endOfYear } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const { searchParams } = new URL(req.url);
    const year = searchParams.get("year") || new Date().getFullYear().toString();

    const consents = await (prisma as any).overtimeConsent.findMany({
      where: { 
        tenantId: tenantId!,
        year: parseInt(year)
      },
      include: {
        employee: { select: { firstName: true, lastName: true, department: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ consents });
  } catch (error) {
    console.error("[GET /api/overtime/consent]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    const body = await req.json();
    const { employeeId, year } = body;

    const givenDate = new Date();
    const validUntil = endOfYear(new Date(year, 11, 31)); // Yıl sonuna kadar geçerli

    const consent = await (prisma as any).overtimeConsent.upsert({
      where: {
        employeeId_year: {
          employeeId,
          year: parseInt(year)
        }
      },
      update: {
        givenDate,
        validUntil,
        status: "ACTIVE"
      },
      create: {
        tenantId: tenantId!,
        employeeId,
        year: parseInt(year),
        givenDate,
        validUntil,
        status: "ACTIVE"
      }
    });

    return NextResponse.json({ consent });
  } catch (error) {
    console.error("[POST /api/overtime/consent]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
