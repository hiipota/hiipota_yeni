import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  req: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = Number(params.id);
  if (isNaN(id)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  // Only SUPER_ADMIN can delete
  if (session.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Only Super Admin can delete surveys" }, { status: 403 });
  }

  try {
    // Perform cascaded delete using raw SQL for maximum reliability
    // 1. Delete answers
    await prisma.$executeRawUnsafe(`DELETE FROM cma_cevap WHERE anket_id = ?`, id);
    
    // 2. Delete response status hashes
    await prisma.$executeRawUnsafe(`DELETE FROM cma_yanit_durum WHERE anket_id = ?`, id);
    
    // 3. Delete AI reports
    await prisma.$executeRawUnsafe(`DELETE FROM cma_ai_rapor WHERE anket_id = ?`, id);
    
    // 4. Delete custom question categories/topics if any
    await prisma.$executeRawUnsafe(`DELETE FROM cma_konu WHERE anket_id = ?`, id);
    
    // 5. Finally delete the survey itself
    await prisma.$executeRawUnsafe(`DELETE FROM cma_anket WHERE id = ?`, id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Survey Delete Error:", error);
    return NextResponse.json({ error: "Failed to delete survey", details: error.message }, { status: 500 });
  }
}
