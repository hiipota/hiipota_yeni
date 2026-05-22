import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { anketId, analysis } = await req.json();

    if (!anketId || !analysis) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
    const userTenantId = (session.user as any)?.tenantId;

    // Security Check: Verify survey belongs to tenant
    const anket: any[] = await prisma.$queryRawUnsafe(
      `SELECT sirket_id FROM cma_anket WHERE id = ?`,
      anketId
    );
    if (!anket?.[0] || (!isSuperAdmin && anket[0].sirket_id !== userTenantId)) {
      return NextResponse.json({ error: "Unauthorized access to this survey" }, { status: 403 });
    }

    // Check if report exists
    const existing: any[] = await prisma.$queryRawUnsafe(
      `SELECT id FROM cma_ai_rapor WHERE anket_id = ?`,
      anketId
    );

    if (existing.length > 0) {
      await prisma.$executeRawUnsafe(`
        UPDATE cma_ai_rapor 
        SET ai_rapor_json = ?, created_at = ?
        WHERE anket_id = ?
      `, analysis, new Date().toISOString(), anketId);
    } else {
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_ai_rapor (anket_id, ai_rapor_json, created_at, prompt_gonderilen, ai_cevap_ham)
        VALUES (?, ?, ?, ?, ?)
      `, anketId, analysis, new Date().toISOString(), "Manüel Entegrasyon", analysis);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("AI Save Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
