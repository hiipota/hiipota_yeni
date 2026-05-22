import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/tenant-versions
 * Retrieves global default version and all tenants with their version override, custom notes, and history logs.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const [tenants, globalSetting] = await Promise.all([
    prisma.tenant.findMany({
      select: { id: true, name: true, logoUrl: true, settingsJson: true }
    }),
    prisma.globalSetting.findUnique({
      where: { id: "current" }
    })
  ]);

  const tenantsData = tenants.map(t => {
    let appVersion = "";
    let versionNotes = "";
    let versionHistory = [];
    let versionUpdatedAt = "";
    try {
      const settings = JSON.parse(t.settingsJson || "{}");
      appVersion = settings.appVersion || "";
      versionNotes = settings.versionNotes || "";
      versionHistory = settings.versionHistory || [];
      versionUpdatedAt = settings.versionUpdatedAt || "";
    } catch (e) {}

    return {
      id: t.id,
      name: t.name,
      logoUrl: t.logoUrl,
      appVersion,
      versionNotes,
      versionHistory,
      versionUpdatedAt
    };
  });

  return NextResponse.json({
    globalVersion: globalSetting?.appVersion || "v2.4.0-Premium",
    tenants: tenantsData
  });
}

/**
 * POST /api/admin/tenant-versions
 * Allows bulk updating all tenants or customizing a single tenant's version with automated history logging.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action, globalVersion, globalNotes, tenantId, tenantVersion, tenantNotes } = body;

    if (action === "BULK") {
      if (!globalVersion) {
        return NextResponse.json({ error: "Sürüm numarası gereklidir." }, { status: 400 });
      }

      // Update global setting fallback version
      await prisma.globalSetting.upsert({
        where: { id: "current" },
        update: { appVersion: globalVersion },
        create: { id: "current", appVersion: globalVersion }
      });

      // Update all tenants to match this version, saving their history
      const tenants = await prisma.tenant.findMany();
      await Promise.all(tenants.map(async (t) => {
        let settings: any = {};
        try { settings = JSON.parse(t.settingsJson || "{}"); } catch (e) {}

        const oldVersion = settings.appVersion || "v2.4.0-Premium";
        const history = settings.versionHistory || [];

        // Save history only if the version actually changed to prevent duplicate logs
        if (oldVersion !== globalVersion) {
          history.push({
            version: oldVersion,
            notes: settings.versionNotes || "Sistem güncellemesi öncesi sürüm",
            date: new Date().toISOString()
          });
        }

        settings.appVersion = globalVersion;
        settings.versionNotes = globalNotes || "";
        settings.versionHistory = history;
        settings.versionUpdatedAt = new Date().toISOString();

        await prisma.tenant.update({
          where: { id: t.id },
          data: { settingsJson: JSON.stringify(settings) }
        });
      }));

      return NextResponse.json({ success: true });
    } 
    
    if (action === "SINGLE") {
      if (!tenantId || !tenantVersion) {
        return NextResponse.json({ error: "Şirket ID ve Sürüm numarası gereklidir." }, { status: 400 });
      }

      const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
      if (!tenant) {
        return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });
      }

      let settings: any = {};
      try { settings = JSON.parse(tenant.settingsJson || "{}"); } catch (e) {}

      const oldVersion = settings.appVersion || "v2.4.0-Premium";
      const history = settings.versionHistory || [];

      if (oldVersion !== tenantVersion) {
        history.push({
          version: oldVersion,
          notes: settings.versionNotes || "Bireysel güncelleme öncesi sürüm",
          date: new Date().toISOString()
        });
      }

      settings.appVersion = tenantVersion;
      settings.versionNotes = tenantNotes || "";
      settings.versionHistory = history;
      settings.versionUpdatedAt = new Date().toISOString();

      await prisma.tenant.update({
        where: { id: tenantId },
        data: { settingsJson: JSON.stringify(settings) }
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Geçersiz işlem tipi" }, { status: 400 });
  } catch (error: any) {
    console.error("Version settings update error:", error);
    return NextResponse.json({ error: "Sürüm ayarları güncellenemedi: " + error.message }, { status: 500 });
  }
}
