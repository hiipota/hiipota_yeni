import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastCmaSurveyInvites } from "@/lib/mail-studio/event-mail";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id, durum } = await req.json();

    if (!id || !durum) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
    const userTenantId = (session.user as any)?.tenantId;

    // Security Check
    const anket = await prisma.$queryRaw<any[]>`
      SELECT sirket_id FROM cma_anket WHERE id = ${id}
    `;
    if (!anket?.[0] || (!isSuperAdmin && anket[0].sirket_id !== userTenantId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    await prisma.$executeRawUnsafe(
      `UPDATE cma_anket SET durum = ? WHERE id = ?`,
      durum, id
    );

    if (durum === "yayinda") {
      const rows: any[] = await prisma.$queryRawUnsafe(
        `SELECT id, adi, bitis_tarihi, sirket_id FROM cma_anket WHERE id = ?`,
        id
      );
      const row = rows[0];
      if (row?.sirket_id) {
        void broadcastCmaSurveyInvites(row.sirket_id, {
          id: Number(row.id),
          adi: row.adi || "CMA Anketi",
          bitisTarihi: row.bitis_tarihi ? String(row.bitis_tarihi) : undefined,
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update Survey Status Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
