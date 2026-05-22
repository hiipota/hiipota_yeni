import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  // SUPER_ADMIN için tenantId opsiyonel, diğerleri için zorunlu (projectId yoksa)
  if (!tenantId && !projectId && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
  }

  try {
    const tasks = await prisma.gorev.findMany({
      where: {
        ...(tenantId ? { proje: { sirket_id: tenantId } } : {}),
        ...(projectId ? { proje_id: projectId } : {})
      },
      include: {
        atananlar: { include: { kullanici: { select: { id: true, firstName: true, lastName: true } } } },
        olusturan: { select: { id: true, firstName: true, lastName: true } },
        alt_gorevler: true,
        _count: { select: { yorumlar: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { gorev_adi, aciklama, proje_id, atanan_id, oncelik, bitis_tarihi, durum } = body;

    const task = await prisma.gorev.create({
      data: {
        gorev_adi,
        aciklama,
        proje_id,
        olusturan_id: session.user.id,
        durum: durum || "Yapılacak",
        oncelik: oncelik || "Orta",
        bitis_tarihi: bitis_tarihi ? new Date(bitis_tarihi) : null,
        atananlar: atanan_id ? {
          create: { kullanici_id: atanan_id }
        } : undefined
      }
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { id, durum, tamamlanma_orani, atananlar } = body;

    const task = await prisma.gorev.update({
      where: { id },
      data: {
        durum,
        tamamlanma_orani,
        // Update assignees if provided
        ...(atananlar ? {
          atananlar: {
            deleteMany: {},
            create: atananlar.map((uid: string) => ({ kullanici_id: uid }))
          }
        } : {})
      }
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.gorev.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
