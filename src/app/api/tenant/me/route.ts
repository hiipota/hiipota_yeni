import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/tenant/me
 * Mevcut kullanıcının şirket bilgilerini (isim ve logo) döner.
 * Tüm roller erişebilir.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      // Süper admin bir şirkete bağlı olmayabilir
      return NextResponse.json({ name: "HİİPOTA", logoUrl: null });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { name: true, logoUrl: true, licenseEnd: true, settingsJson: true }
    });

    if (!tenant) return NextResponse.json({ name: "HİİPOTA", logoUrl: null });

    return NextResponse.json(tenant);
  } catch (error) {
    console.error("[GET /api/tenant/me]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
