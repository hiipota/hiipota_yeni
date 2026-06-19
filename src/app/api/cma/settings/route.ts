import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any)?.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Missing tenantId" }, { status: 400 });

  try {
    const settings: any[] = await prisma.$queryRawUnsafe(
      `SELECT karsilastirma_izni as karsilastirmaIzni, son_soru_seti as sonSoruSeti FROM cma_sirket_ayar WHERE sirket_id = ?`,
      tenantId
    );

    return NextResponse.json(settings[0] || { karsilastirmaIzni: false, sonSoruSeti: null });
  } catch (error) {
    console.error("Settings Fetch Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  try {
    const { karsilastirmaIzni, sonSoruSeti } = await req.json();
    const tenantId = (session.user as any)?.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Missing tenantId" }, { status: 400 });

    // Check if exists
    const existing: any[] = await prisma.$queryRawUnsafe(
      `SELECT sirket_id FROM cma_sirket_ayar WHERE sirket_id = ?`,
      tenantId
    );

    if (existing.length > 0) {
      // Update
      let query = `UPDATE cma_sirket_ayar SET sirket_id = ?`;
      const params = [tenantId];
      
      if (karsilastirmaIzni !== undefined) {
        query += `, karsilastirma_izni = ?`;
        params.push(karsilastirmaIzni ? 1 : 0);
      }
      if (sonSoruSeti !== undefined) {
        query += `, son_soru_seti = ?`;
        params.push(sonSoruSeti);
      }
      
      query += ` WHERE sirket_id = ?`;
      params.push(tenantId);
      
      await prisma.$executeRawUnsafe(query, ...params);
    } else {
      // Insert
      await prisma.$executeRawUnsafe(
        `INSERT INTO cma_sirket_ayar (sirket_id, karsilastirma_izni, son_soru_seti) VALUES (?, ?, ?)`,
        tenantId,
        karsilastirmaIzni ? 1 : 0,
        sonSoruSeti || null
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Settings Save Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
