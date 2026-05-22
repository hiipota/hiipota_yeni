import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { gorev_id, sure_dakika, aciklama, tarih } = body;

    const entry = await prisma.zamanKaydi.create({
      data: {
        gorev_id,
        kullanici_id: session.user.id,
        sure_dakika,
        aciklama,
        tarih: tarih ? new Date(tarih) : new Date(),
      }
    });

    return NextResponse.json(entry);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const gorevId = searchParams.get("gorevId");

  try {
    const entries = await prisma.zamanKaydi.findMany({
      where: { gorev_id: gorevId as string },
      include: {
        kullanici: { select: { id: true, firstName: true, lastName: true } }
      },
      orderBy: { tarih: "desc" }
    });

    return NextResponse.json(entries);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
