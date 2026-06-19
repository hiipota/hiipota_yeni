import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const body = await request.json();
    const allowedFields = ["maxEmployees", "activeModules", "isActive", "licenseEnd", "logoUrl"];
    
    const updateData: any = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        updateData[key] = body[key];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "Güncellenecek alan bulunamadı" }, { status: 400 });
    }

    const tenant = await prisma.tenant.update({
      where: { id: params.id },
      data: updateData,
    });

    if (updateData.activeModules !== undefined) {
      await logSettingsChange({
        tenantId: params.id,
        userId: session.user.id,
        area: "TENANT_MODULES",
        summary: "Şirket modül listesi güncellendi",
        changes: { activeModules: updateData.activeModules },
      });
    } else {
      await logSettingsChange({
        tenantId: params.id,
        userId: session.user.id,
        area: "TENANT",
        summary: "Şirket ayarları güncellendi",
        changes: updateData,
      });
    }

    return NextResponse.json(tenant);
  } catch (error) {
    console.error("Tenant güncelleme hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
