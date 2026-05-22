import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Load existing answers for a specific hash
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const uuidHash = searchParams.get("uuidHash");

  if (!uuidHash) return NextResponse.json({ error: "Missing hash" }, { status: 400 });

  try {
    const answers: any[] = await prisma.$queryRawUnsafe(
      `SELECT soru_id, cevap as deger, free_text as cevap_metni FROM cma_cevap WHERE uuid_hash = ?`,
      uuidHash
    );
    return NextResponse.json({ answers });
  } catch (error) {
    console.error("CMA Draft Load Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST: Save answers (can be draft 'devam' or final 'tamamlandi')
export async function POST(req: NextRequest) {
  try {
    const { uuidHash, anketId, cevaplar, status = "tamamlandi" } = await req.json();

    if (!uuidHash || !anketId || !cevaplar) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Save each answer with upsert logic
    for (const cevap of cevaplar) {
      const aid = Number(anketId);
      const sid = Number(cevap.soruId);
      const val = Number(cevap.deger || 0);
      const txt = cevap.text || "";

      // Check if exists
      const existing: any[] = await prisma.$queryRawUnsafe(
        `SELECT id FROM cma_cevap WHERE uuid_hash = ? AND anket_id = ? AND soru_id = ?`,
        uuidHash, aid, sid
      );

      if (existing.length > 0) {
        await prisma.$executeRawUnsafe(
          `UPDATE cma_cevap SET cevap = ?, free_text = ?, timestamp = ? WHERE uuid_hash = ? AND anket_id = ? AND soru_id = ?`,
          val, txt, new Date().toISOString(), uuidHash, aid, sid
        );
      } else {
        await prisma.$executeRawUnsafe(
          `INSERT INTO cma_cevap (uuid_hash, anket_id, soru_id, cevap, free_text, timestamp) VALUES (?, ?, ?, ?, ?, ?)`,
          uuidHash, aid, sid, val, txt, new Date().toISOString()
        );
      }
    }

    // Update status in yanit_durum
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_yanit_durum (uuid_hash, anket_id, durum)
      VALUES (?, ?, ?)
      ON CONFLICT(uuid_hash, anket_id) DO UPDATE SET durum = EXCLUDED.durum
    `, uuidHash, Number(anketId), status);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("CMA Respond API Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
