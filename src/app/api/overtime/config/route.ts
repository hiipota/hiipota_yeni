import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ALLOWED_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    let config = await (prisma as any).overtimeConfig.findUnique({ where: { tenantId: tenantId! } });
    if (!config) {
      config = await (prisma as any).overtimeConfig.create({ data: { tenantId: tenantId! } });
    }

    return NextResponse.json({ config });
  } catch (error) {
    console.error("[GET /api/overtime/config]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || !ALLOWED_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi bulunamadı" }, { status: 400 });

    const body = await req.json();
    const { config: configUpdate } = body;

    const config = await (prisma as any).overtimeConfig.upsert({
      where: { tenantId: tenantId! },
      create: { tenantId: tenantId!, ...configUpdate },
      update: configUpdate,
    });

    // Audit Log (Optional but recommended)
    await (prisma as any).overtimeAuditLog.create({
      data: {
        tenantId: tenantId!,
        employeeId: session.user.id!, // Using user ID as fallback if no employee link yet
        actionType: "CONFIG_UPDATED",
        newValue: JSON.stringify(configUpdate),
      },
    });

    return NextResponse.json({ config, message: "Ayarlar başarıyla güncellendi" });
  } catch (error) {
    console.error("[PUT /api/overtime/config]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
