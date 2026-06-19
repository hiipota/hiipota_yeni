import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  LOADER_COMPARE_KEYS,
  formatCompareRow,
  formatFieldValue,
} from "@/lib/settings-audit-labels";

function parseSettings(raw: string | null | undefined) {
  try {
    return JSON.parse(raw || "{}") as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** GET /api/admin/settings-compare?tenantA=&tenantB= */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const tenantA = req.nextUrl.searchParams.get("tenantA");
  const tenantB = req.nextUrl.searchParams.get("tenantB");

  if (!tenantA || !tenantB) {
    return NextResponse.json({ error: "İki şirket seçilmeli" }, { status: 400 });
  }

  const tenants = await prisma.tenant.findMany({
    where: { id: { in: [tenantA, tenantB] } },
    select: {
      id: true,
      name: true,
      settingsJson: true,
      activeModules: true,
      capacityWarningLimit: true,
    },
  });

  const a = tenants.find((t) => t.id === tenantA);
  const b = tenants.find((t) => t.id === tenantB);

  if (!a || !b) {
    return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });
  }

  const settingsA = parseSettings(a.settingsJson);
  const settingsB = parseSettings(b.settingsJson);

  const loaderRows = LOADER_COMPARE_KEYS.map((key) =>
    formatCompareRow(key, settingsA[key], settingsB[key])
  );

  let modulesA = 0;
  let modulesB = 0;
  try {
    modulesA = JSON.parse(a.activeModules || "[]").length;
    modulesB = JSON.parse(b.activeModules || "[]").length;
  } catch {
    /* ignore */
  }

  return NextResponse.json({
    tenantA: { id: a.id, name: a.name },
    tenantB: { id: b.id, name: b.name },
    loader: loaderRows,
    summary: {
      capacityWarningLimit: {
        label: "Kapasite uyarı limiti",
        a: formatFieldValue("TENANT", "capacityWarningLimit", a.capacityWarningLimit),
        b: formatFieldValue("TENANT", "capacityWarningLimit", b.capacityWarningLimit),
        differs: a.capacityWarningLimit !== b.capacityWarningLimit,
      },
      activeModuleCount: {
        label: "Aktif modül sayısı",
        a: `${modulesA}`,
        b: `${modulesB}`,
        differs: modulesA !== modulesB,
      },
    },
    differenceCount:
      loaderRows.filter((r) => r.differs).length +
      (a.capacityWarningLimit !== b.capacityWarningLimit ? 1 : 0) +
      (modulesA !== modulesB ? 1 : 0),
  });
}
