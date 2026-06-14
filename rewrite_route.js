const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/app/api/admin/tenant-settings/route.ts');

const cleanContent = `export const dynamic = "force-dynamic";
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
    return NextResponse.json({ error: "Tenant ID bulunamadi" }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: targetTenantId },
    select: { settingsJson: true, capacityWarningLimit: true },
  });

  const settings = JSON.parse(tenant?.settingsJson || "{}");
  settings.capacityWarningLimit = tenant?.capacityWarningLimit ?? 85;

  return NextResponse.json(settings);
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const applyAll = searchParams.get("applyAll") === "true" && session.user.role === "SUPER_ADMIN";
  console.log("PATCH request received. applyAll:", applyAll, "tenantId param:", searchParams.get("tenantId"));

  const targetTenantId = (session.user.role === "SUPER_ADMIN" && searchParams.get("tenantId")) 
    ? searchParams.get("tenantId") 
    : session.user.tenantId;

  if (!targetTenantId && !applyAll) {
    console.log("Failing with Tenant ID bulunamadi"); 
    return NextResponse.json({ error: "Tenant ID bulunamadi" }, { status: 400 });
  }

  if (session.user.role !== "COMPANY_ADMIN" && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Sadece yoneticiler ayarlari degistirebilir" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { capacityWarningLimit, ...newSettings } = body;

    if (applyAll) {
      const allTenants = await prisma.tenant.findMany({ select: { id: true, settingsJson: true } });
      for (const tenant of allTenants) {
        let currentSettings = {}; 
        try { 
          currentSettings = JSON.parse(tenant.settingsJson || "{}"); 
        } catch (e) { 
          console.error("JSON parse error for tenant", tenant.id, e); 
        }
        
        const mergedSettings = { ...currentSettings, ...newSettings };
        const updateData: any = {
          settingsJson: JSON.stringify(mergedSettings)
        };
        if (capacityWarningLimit !== undefined) {
          updateData.capacityWarningLimit = parseInt(capacityWarningLimit);
        }
        await prisma.tenant.update({
          where: { id: tenant.id },
          data: updateData,
        });
      }
      return NextResponse.json({ success: true, message: "Tum sirketler basariyla guncellendi" });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: targetTenantId },
      select: { settingsJson: true },
    });

    let currentSettings = {}; 
    try { 
      currentSettings = JSON.parse(tenant?.settingsJson || "{}"); 
    } catch (e) { 
      console.error("JSON parse error for tenant", tenant?.id, e); 
    }
    
    const mergedSettings = { ...currentSettings, ...newSettings };
    const updateData: any = {
      settingsJson: JSON.stringify(mergedSettings),
    };
    
    if (capacityWarningLimit !== undefined) {
      updateData.capacityWarningLimit = parseInt(capacityWarningLimit);
    }

    await prisma.tenant.update({
      where: { id: targetTenantId },
      data: updateData,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Guncelleme hatasi:", error);
    return NextResponse.json({ error: "Guncelleme hatasi" }, { status: 500 });
  }
}`;

fs.writeFileSync(p, cleanContent, 'utf8');
console.log("Rewrote route.ts with clean content");
