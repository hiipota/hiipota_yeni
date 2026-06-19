import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

/** GET /api/admin/security-settings */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = session.user.tenantId;

  if (isSuperAdmin) {
    // Tüm şirketlerin güvenlik ayarları
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        lockoutDurationMinutes: true,
        passwordExpiryDays: true,
        maxFailedAttempts: true,
        twoFactorMode: true,
      },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ tenants });
  }

  if (!tenantId) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      name: true,
      lockoutDurationMinutes: true,
      passwordExpiryDays: true,
      maxFailedAttempts: true,
      twoFactorMode: true,
    },
  });

  return NextResponse.json({ tenant });
}

/** PUT /api/admin/security-settings */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  }

  const body = await req.json();
  const { tenantId, lockoutDurationMinutes, passwordExpiryDays, maxFailedAttempts } = body;

  // Şirket admin sadece kendi şirketini güncelleyebilir
  const targetTenantId = isSuperAdmin ? tenantId : session.user.tenantId;
  if (!targetTenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const before = await prisma.tenant.findUnique({
    where: { id: targetTenantId },
    select: { lockoutDurationMinutes: true, passwordExpiryDays: true, maxFailedAttempts: true },
  });

  const updated = await prisma.tenant.update({
    where: { id: targetTenantId },
    data: {
      ...(lockoutDurationMinutes !== undefined && { lockoutDurationMinutes: Number(lockoutDurationMinutes) }),
      ...(passwordExpiryDays !== undefined && { passwordExpiryDays: Number(passwordExpiryDays) }),
      ...(maxFailedAttempts !== undefined && { maxFailedAttempts: Number(maxFailedAttempts) }),
    },
  });

  await logSettingsChange({
    tenantId: targetTenantId,
    userId: session.user.id,
    area: "SECURITY",
    summary: "Güvenlik ayarları güncellendi",
    changes: { lockoutDurationMinutes, passwordExpiryDays, maxFailedAttempts },
    previousChanges: before ?? undefined,
  });

  return NextResponse.json({ success: true, tenant: updated });
}
