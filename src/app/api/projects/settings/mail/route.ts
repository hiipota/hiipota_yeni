import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  try {
    const settings = await prisma.projeMailAyari.findUnique({
      where: { tenantId }
    });

    return NextResponse.json(settings || {
      yeni_gorev_konu: "Yeni Görev Atandı: {gorev_adi}",
      yeni_gorev_body: "Merhaba {kullanici_adi},\n\n{proje_adi} projesinde size yeni bir görev atandı: {gorev_adi}",
      gecikme_konu: "Geciken Görev Uyarısı: {gorev_adi}",
      gecikme_body: "Merhaba,\n\n{gorev_adi} görevinin termin tarihi geçmiştir. Lütfen güncelleyiniz.",
      tamamlandi_konu: "Görev Tamamlandı: {gorev_adi}",
      tamamlandi_body: "Tebrikler,\n\n{gorev_adi} görevi başarıyla tamamlandı.",
      mention_konu: "Bir yorumda etiketlendiniz",
      mention_body: "{proje_adi} projesinde bir yorumda sizden bahsedildi.",
      ai_destegi_aktif: true,
      zaman_cizelgesi_aktif: true,
      ekip_yuk_analizi_aktif: true,
      dosya_paylasimi_aktif: true
    });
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
    const { tenantId, ...settings } = body;

    const tId = session.user.role === "SUPER_ADMIN" ? (tenantId || session.user.tenantId) : session.user.tenantId;

    const result = await prisma.projeMailAyari.upsert({
      where: { tenantId: tId },
      update: {
        ...settings,
        tenantId: tId
      },
      create: {
        tenantId: tId,
        ...settings
      }
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
