export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const targetTenantId = (session.user.role === "SUPER_ADMIN" && searchParams.get("tenantId")) 
    ? searchParams.get("tenantId") 
    : session.user.tenantId;

  if (!targetTenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetTenantId },
    select: { settingsJson: true },
  });

  return NextResponse.json(JSON.parse(tenant?.settingsJson || "{}"));
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const targetTenantId = (session.user.role === "SUPER_ADMIN" && searchParams.get("tenantId")) 
    ? searchParams.get("tenantId") 
    : session.user.tenantId;

  if (!targetTenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  if (session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece yöneticiler ayarları değiştirebilir" }, { status: 403 });
  }

  try {
    const newSettings = await req.json();
    const applyAll = searchParams.get("applyAll") === "true" && session.user.role === "SUPER_ADMIN";

    if (applyAll) {
      const allTenants = await prisma.tenant.findMany({ select: { id: true, settingsJson: true } });
      for (const tenant of allTenants) {
        const currentSettings = JSON.parse(tenant.settingsJson || "{}");
        const mergedSettings = { ...currentSettings, ...newSettings };
        await prisma.tenant.update({
          where: { id: tenant.id },
          data: { settingsJson: JSON.stringify(mergedSettings) },
        });
      }
      return NextResponse.json({ success: true, message: "Tüm şirketler başarıyla güncellendi" });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: targetTenantId },
      select: { settingsJson: true },
    });

    const currentSettings = JSON.parse(tenant?.settingsJson || "{}");
    const mergedSettings = { ...currentSettings, ...newSettings };

    await prisma.tenant.update({
      where: { id: targetTenantId },
      data: { settingsJson: JSON.stringify(mergedSettings) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Güncelleme hatası" }, { status: 500 });
  }
}
