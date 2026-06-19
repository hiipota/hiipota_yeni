import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSettingsChange } from "@/lib/settings-audit";
import { packageLabel } from "@/lib/module-packages";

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
    const packageId = body.modulePackageId as string | undefined;
    const allowedFields = [
      "maxEmployees",
      "activeModules",
      "isActive",
      "licenseEnd",
      "logoUrl",
    ];

    const updateData: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        updateData[key] = body[key];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "Güncellenecek alan bulunamadı" }, { status: 400 });
    }

    const existing = await prisma.tenant.findUnique({
      where: { id: params.id },
      select: {
        activeModules: true,
        maxEmployees: true,
        isActive: true,
        licenseEnd: true,
        logoUrl: true,
      },
    });

    const previousChanges: Record<string, unknown> = {};
    if (existing) {
      for (const key of Object.keys(updateData)) {
        const val = existing[key as keyof typeof existing];
        if (val !== undefined) previousChanges[key] = val;
      }
    }

    const tenant = await prisma.tenant.update({
      where: { id: params.id },
      data: updateData,
    });

    if (packageId && updateData.activeModules !== undefined) {
      await logSettingsChange({
        tenantId: params.id,
        userId: session.user.id,
        area: "MODULE_PACKAGE",
        summary: `"${packageLabel(packageId)}" modül paketi uygulandı`,
        changes: {
          modulePackageId: packageId,
          activeModules: updateData.activeModules,
        },
        previousChanges: existing?.activeModules
          ? { activeModules: existing.activeModules }
          : undefined,
      });
    } else if (updateData.activeModules !== undefined) {
      await logSettingsChange({
        tenantId: params.id,
        userId: session.user.id,
        area: "TENANT_MODULES",
        summary: "Şirket modül listesi güncellendi",
        changes: { activeModules: updateData.activeModules },
        previousChanges: existing?.activeModules
          ? { activeModules: existing.activeModules }
          : undefined,
      });
    } else {
      await logSettingsChange({
        tenantId: params.id,
        userId: session.user.id,
        area: "TENANT",
        summary: "Şirket ayarları güncellendi",
        changes: updateData,
        previousChanges:
          Object.keys(previousChanges).length > 0 ? previousChanges : undefined,
      });
    }

    return NextResponse.json(tenant);
  } catch (error) {
    console.error("Tenant güncelleme hatası:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
