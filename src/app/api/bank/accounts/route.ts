import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/bank/accounts
 * Personel banka hesaplarını listeler.
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = isSuperAdmin ? req.nextUrl.searchParams.get("tenantId") : session.user.tenantId;

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;

  // Yetki Kontrolü: EMPLOYEE sadece kendi hesaplarını görebilir
  if (session.user.role === "EMPLOYEE") {
    where.employee = { email: session.user.email! };
  }

  const accounts = await prisma.bankAccount.findMany({
    where,
    select: {
      id: true,
      bankName: true,
      accountName: true,
      iban: true,
      isPrimary: true,
      createdAt: true,
      employee: { select: { firstName: true, lastName: true, email: true } },
      tenant: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ accounts });
}

/**
 * POST /api/bank/accounts
 * Yeni banka hesabı ekler.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { employeeId, bankName, accountName, iban, isPrimary } = body;
  const tenantId = session.user.role === "SUPER_ADMIN" ? body.tenantId : session.user.tenantId;

  if (!employeeId || !bankName || !iban || !tenantId) {
    return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
  }

  try {
    const account = await prisma.bankAccount.create({
      data: {
        tenantId,
        employeeId,
        bankName,
        accountName,
        iban,
        isPrimary: isPrimary ?? true
      }
    });
    return NextResponse.json({ success: true, account });
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Bu IBAN zaten kayıtlı." }, { status: 400 });
    }
    return NextResponse.json({ error: "Hata oluştu." }, { status: 500 });
  }
}
