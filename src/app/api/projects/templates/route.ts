import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  try {
    const templates = await prisma.projeSablonu.findMany({
      where: tenantId ? { tenantId } : {},
      include: { gorev_setleri: true }
    });

    return NextResponse.json(templates);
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
    const { sablon_adi, aciklama, kategori, gorevler } = body;
    const tenantId = session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    const template = await prisma.projeSablonu.create({
      data: {
        sablon_adi,
        aciklama,
        kategori,
        tenantId,
        gorev_setleri: {
          create: gorevler.map((g: any) => ({
            gorev_adi: g.gorev_adi,
            aciklama: g.aciklama,
            oncelik: g.oncelik || "Orta",
            gun_offset: g.gun_offset || 0,
            sure_gun: g.sure_gun || 1
          }))
        }
      },
      include: { gorev_setleri: true }
    });

    return NextResponse.json(template);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
