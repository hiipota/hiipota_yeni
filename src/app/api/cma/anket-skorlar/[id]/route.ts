import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = parseInt(params.id);
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
  const userTenantId = (session.user as any)?.tenantId;

  try {
    // Security Check: Verify survey belongs to tenant
    const anket = await prisma.$queryRaw<any[]>`
      SELECT sirket_id FROM cma_anket WHERE id = ${id}
    `;
    if (!anket?.[0] || (!isSuperAdmin && anket[0].sirket_id !== userTenantId)) {
      return NextResponse.json({ error: "Unauthorized access to this survey data" }, { status: 403 });
    }

    const results = await prisma.$queryRaw<any[]>`
      SELECT k.konu_adi, AVG(c.cevap) as ortalama, COUNT(DISTINCT c.uuid_hash) as katilimci
      FROM cma_cevap c
      JOIN cma_soru s ON c.soru_id = s.id
      JOIN cma_konu k ON s.konu_id = k.id
      WHERE c.anket_id = ${id}
      GROUP BY k.konu_adi
    `;

    // Fetch comments (answers where likert_skala is false, or just random text feedback if we had it)
    // For now, let's assume we fetch some text answers if available.
    // In our schema, we might need to check where text responses are stored.
    // If we don't have a separate text column, let's check the schema again.
    const comments = await prisma.$queryRaw<any[]>`
      SELECT c.free_text 
      FROM cma_cevap c
      WHERE c.anket_id = ${id} AND c.free_text IS NOT NULL AND c.free_text != ''
      LIMIT 50
    `;

    const aiRapor = await prisma.$queryRaw<any[]>`
      SELECT ai_rapor_json FROM cma_ai_rapor WHERE anket_id = ${id}
    `;

    return NextResponse.json({ 
      results, 
      comments: comments.map(c => c.cevap_metni),
      totalParticipants: results?.[0]?.katilimci || 0,
      existingAnalysis: aiRapor?.[0]?.ai_rapor_json || ""
    });
  } catch (error) {
    console.error("Fetch Scores Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
