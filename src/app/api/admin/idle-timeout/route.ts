import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

/** GET /api/admin/idle-timeout
 * SuperAdmin → tüm şirketlerin listesi + süreleri
 * CompanyAdmin → kendi şirketinin süresi
 */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (isSuperAdmin) {
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        idleTimeoutMinutes: true,
        idleTimeoutChangedBy: true,
        idleTimeoutChangedAt: true,
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ tenants });
  }

  if (isCompanyAdmin && session.user.tenantId) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: {
        id: true,
        name: true,
        idleTimeoutMinutes: true,
        idleTimeoutChangedBy: true,
        idleTimeoutChangedAt: true,
      },
    });
    return NextResponse.json({ tenant });
  }

  // Normal kullanıcı: sadece kendi tenant'ının süresini öğren
  if (session.user.tenantId) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId },
      select: { idleTimeoutMinutes: true },
    });
    return NextResponse.json({ idleTimeoutMinutes: tenant?.idleTimeoutMinutes ?? 15 });
  }

  return NextResponse.json({ idleTimeoutMinutes: 15 });
}

/** PUT /api/admin/idle-timeout
 * Body: { tenantId?, minutes: number, applyToAll?: boolean }
 * applyToAll = true → sadece SuperAdmin kullanabilir, tüm şirketlere uygula
 */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  }

  const body = await req.json();
  const { tenantId, minutes, applyToAll } = body;

  if (!minutes || minutes < 1 || minutes > 480) {
    return NextResponse.json({ error: "Süre 1-480 dakika arasında olmalıdır" }, { status: 400 });
  }

  const changedBy = (session.user as any).name || session.user.email || session.user.id;
  const changedAt = new Date();

  // Tüm şirketlere uygula (sadece SuperAdmin)
  if (applyToAll && isSuperAdmin) {
    await prisma.tenant.updateMany({
      data: {
        idleTimeoutMinutes: Number(minutes),
        idleTimeoutChangedBy: changedBy,
        idleTimeoutChangedAt: changedAt,
      },
    });
    return NextResponse.json({ success: true, appliedToAll: true, minutes });
  }

  // Belirli şirketi güncelle
  const targetTenantId = isSuperAdmin ? tenantId : session.user.tenantId;
  if (!targetTenantId) {
    return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });
  }

  // CompanyAdmin sadece kendi şirketini güncelleyebilir
  if (isCompanyAdmin && targetTenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Yetki hatası" }, { status: 403 });
  }

  const updated = await prisma.tenant.update({
    where: { id: targetTenantId },
    data: {
      idleTimeoutMinutes: Number(minutes),
      idleTimeoutChangedBy: changedBy,
      idleTimeoutChangedAt: changedAt,
    },
    select: {
      id: true,
      name: true,
      idleTimeoutMinutes: true,
      idleTimeoutChangedBy: true,
      idleTimeoutChangedAt: true,
    },
  });

  await logSettingsChange({
    tenantId: targetTenantId,
    userId: session.user.id,
    area: "IDLE_TIMEOUT",
    summary: "Oturum süresi güncellendi",
    changes: { idleTimeoutMinutes: Number(minutes) },
  });

  return NextResponse.json({ success: true, tenant: updated });
}
