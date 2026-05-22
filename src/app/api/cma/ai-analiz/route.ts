import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { anketId } = await req.json();

    if (!anketId) return NextResponse.json({ error: "Missing anketId" }, { status: 400 });

    // 1. Fetch all answers for this survey
    const answers = await prisma.$queryRawUnsafe<any[]>(`
      SELECT s.soru_metni, k.konu_adi, AVG(c.cevap) as ortalama
      FROM cma_cevap c
      JOIN cma_soru s ON c.soru_id = s.id
      JOIN cma_konu k ON s.konu_id = k.id
      WHERE c.anket_id = ${anketId}
      GROUP BY s.soru_metni, k.konu_adi
    `);

    // 2. Mock AI Logic (In real world, send this to Gemini)
    const reportJson = JSON.stringify({
      skorlar: answers.reduce((acc, curr) => {
        acc[curr.konu_adi] = (acc[curr.konu_adi] || 0) + Number(curr.ortalama);
        return acc;
      }, {} as any),
      ozet: "AI tarafından üretilen otomatik analiz: Şirket kültürü ve stratejik hizalanma genel olarak pozitif yönde seyrediyor. Özellikle yönetim şeffaflığı konusunda yüksek skorlar gözlemlendi.",
      oneri: "İK süreçlerinde dijitalleşme adımlarının hızlandırılması tavsiye edilir."
    });

    // 3. Save AI Report
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_ai_rapor (anket_id, prompt_gonderilen, ai_cevap_ham, ai_rapor_json, created_at)
      VALUES (${anketId}, 'Analyze the following results...', 'Mock AI Analysis', '${reportJson}', '${new Date().toISOString()}')
    `);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CMA AI Analysis Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
