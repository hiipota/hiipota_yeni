import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  // SUPER_ADMIN için tenantId opsiyonel (boşsa tüm projeleri görür), diğerleri için zorunlu.
  if (!tenantId && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
  }

  try {
    const projects = await prisma.proje.findMany({
      where: tenantId ? { sirket_id: tenantId } : {},
      include: {
        olusturucu: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { gorevler: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(projects);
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
    const { proje_adi, aciklama, baslangic_tarihi, bitis_tarihi, sirket_id } = body;

    // SUPER_ADMIN ise body'den gelen sirket_id'yi kullanabilir, yoksa kendi tenantId'sini kullanır.
    const tenantId = session.user.role === "SUPER_ADMIN" ? (sirket_id || session.user.tenantId) : session.user.tenantId;
    
    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    const project = await prisma.proje.create({
      data: {
        proje_adi,
        aciklama,
        baslangic_tarihi: baslangic_tarihi ? new Date(baslangic_tarihi) : null,
        bitis_tarihi: bitis_tarihi ? new Date(bitis_tarihi) : null,
        olusturucu_id: session.user.id,
        sirket_id: tenantId,
      }
    });

    // Default statuses for new project if needed, or global per company
    // For now, we use dynamic statuses from GorevDurumu table if they exist, 
    // otherwise fallback to defaults in UI.

    return NextResponse.json(project);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
