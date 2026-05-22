import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = (session.user as any)?.tenantId;
    const body = await req.json();
    const { adi, baslangicTarihi, bitisTarihi, soruSayisi } = body;

    if (!tenantId || !adi || !baslangicTarihi || !bitisTarihi) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Robust Raw SQL Insert for Windows/SQLite compatibility
    const now = new Date().toISOString();
    await prisma.$executeRawUnsafe(
      `INSERT INTO cma_anket (sirket_id, adi, donem, baslangic_tarihi, bitis_tarihi, durum, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      tenantId, adi, "", String(baslangicTarihi), String(bitisTarihi), "taslak", now
    );

    // Fetch the last inserted ID to return (SQLite specific)
    const lastAnket: any[] = await prisma.$queryRawUnsafe(`SELECT last_insert_rowid() as id`);
    const anketId = lastAnket[0]?.id;

    // IMPORTANT: Convert BigInt to Number for JSON serialization
    return NextResponse.json({ success: true, anket: { id: anketId ? Number(anketId) : null } });
  } catch (error: any) {
    console.error("CMA Create Survey Error:", error);
    return NextResponse.json({ 
      error: "Internal Server Error", 
      details: error.message,
      stack: error.stack
    }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = (session.user as any)?.tenantId;
    const anketler = await (prisma as any).cmaAnket.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(anketler);
  } catch (error) {
    console.error("CMA Fetch Surveys Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
