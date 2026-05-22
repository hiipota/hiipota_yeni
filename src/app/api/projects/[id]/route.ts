import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const body = await request.json();
    const { proje_adi, aciklama, baslangic_tarihi, bitis_tarihi, durum } = body;

    const project = await prisma.proje.update({
      where: { id },
      data: {
        proje_adi,
        aciklama,
        durum,
        baslangic_tarihi: baslangic_tarihi ? new Date(baslangic_tarihi) : undefined,
        bitis_tarihi: bitis_tarihi ? new Date(bitis_tarihi) : undefined,
      }
    });

    return NextResponse.json(project);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    // Delete all related tasks first (Prisma might handle this via cascade if configured, but safe to be explicit if not)
    // Actually, checking schema.prisma for relations:
    // Proje model has gorevler Gorev[]
    // Gorev model has proje_id Proje @relation(fields: [proje_id], references: [id])
    
    // In our schema, we usually don't have onDelete: Cascade explicitly unless specified.
    // Let's delete tasks manually to avoid foreign key constraints errors.
    await prisma.gorev.deleteMany({
      where: { proje_id: id }
    });

    await prisma.proje.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
