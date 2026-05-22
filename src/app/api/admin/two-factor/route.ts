import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** GET /api/admin/two-factor — 2FA modunu sorgula */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";
  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const tenantId = isSuperAdmin
    ? req.nextUrl.searchParams.get("tenantId")
    : session.user.tenantId;

  if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { twoFactorMode: true, name: true },
  });

  return NextResponse.json({ twoFactorMode: tenant?.twoFactorMode ?? "NONE", tenantName: tenant?.name });
}

/** PUT /api/admin/two-factor — 2FA modunu güncelle */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";
  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const { tenantId: bodyTenantId, twoFactorMode } = await req.json();
  const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });

  const valid = ["NONE", "EMAIL", "SMS", "BOTH"];
  if (!valid.includes(twoFactorMode)) {
    return NextResponse.json({ error: "Geçersiz 2FA modu" }, { status: 400 });
  }

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { twoFactorMode },
  });

  return NextResponse.json({ success: true, twoFactorMode });
}
