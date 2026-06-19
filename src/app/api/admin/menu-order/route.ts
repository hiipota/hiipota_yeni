import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";
import { logSettingsChange } from "@/lib/settings-audit";

// Varsayılan menü sırası (sabit tanımlı)
const DEFAULT_MENU_ORDER = [
  "dashboard",
  "employees",
  "onboarding_settings",
  "onboarding_tracking",
  "leave",
  "performance",
  "performance360",
  "assets",
  "announcements",
  "expense",
  "bank",
  "compliance",
  "approvals",
  "movements",
  "overtime",
  "fleet",
  "tickets",
  "projects",
  "visitors",
  "reports",
  "surveys",
  "marketplace",
  "crm",
  "meetings",
  "exams",
  "training-needs",
  "procedures"
];

/** GET /api/admin/menu-order?tenantId=xxx */
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  const tenantId = isSuperAdmin
    ? (req.nextUrl.searchParams.get("tenantId") ?? null)
    : session.user.tenantId;

  if (!tenantId) {
    // Süper admin henüz şirket seçmedi — kendi tercihlerinden veya varsayılandan döndür
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { uiPreferences: true }
    });
    
    let order = DEFAULT_MENU_ORDER;
    if (user?.uiPreferences) {
      try {
        const prefs = JSON.parse(user.uiPreferences);
        if (Array.isArray(prefs.menuOrder)) order = prefs.menuOrder;
      } catch {}
    }

    return NextResponse.json({ menuOrder: order, tenantId: null });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { menuOrder: true, name: true, activeModules: true },
  });

  if (!tenant) return NextResponse.json({ error: "Şirket bulunamadı" }, { status: 404 });

  let order: string[];
  let activeModules: string[];
  try {
    order = JSON.parse(tenant.menuOrder);
    if (!Array.isArray(order) || order.length === 0) order = DEFAULT_MENU_ORDER;
  } catch {
    order = DEFAULT_MENU_ORDER;
  }

  try {
    activeModules = JSON.parse(tenant.activeModules || "[]");
  } catch {
    activeModules = [];
  }

  // Yeni eklenmiş menü öğelerini sona ekle (geriye dönük uyumluluk)
  const missing = DEFAULT_MENU_ORDER.filter((k) => !order.includes(k));
  order = [...order, ...missing];

  return NextResponse.json({ 
    menuOrder: order, 
    activeModules,
    tenantId, 
    tenantName: tenant.name 
  });
}

/** PUT /api/admin/menu-order */
export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isCompanyAdmin) {
    return NextResponse.json({ error: "Yetki gerekli" }, { status: 403 });
  }

  const { tenantId: bodyTenantId, menuOrder, applyToAll } = await req.json();
  const tenantId = isSuperAdmin ? bodyTenantId : session.user.tenantId;

  if (!tenantId && !applyToAll) return NextResponse.json({ error: "Şirket ID gerekli" }, { status: 400 });
  if (!Array.isArray(menuOrder)) return NextResponse.json({ error: "Geçersiz menü sırası" }, { status: 400 });

  // Settings her zaman sonda, onu listeden çıkar (sidebar ayrıca ekler)
  const filtered = menuOrder.filter((k: string) => k !== "settings");
  const menuOrderStr = JSON.stringify(filtered);

  if (isSuperAdmin && applyToAll) {
    // Tüm şirketlere uygula
    await prisma.tenant.updateMany({
      data: { menuOrder: menuOrderStr },
    });

    // Süper adminin kendi tercihini de güncelle
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    let prefs = {};
    try { prefs = JSON.parse(user?.uiPreferences || "{}"); } catch {}
    
    await prisma.user.update({
      where: { id: session.user.id },
      data: { uiPreferences: JSON.stringify({ ...prefs, menuOrder: filtered }) }
    });

    // AUDIT LOG
    await logSystem({
      tenantId: "system",
      userId: session.user.id,
      type: "AUDIT",
      level: "DETAILED",
      data: { action: "BULK_UPDATE_MENU_ORDER", menuOrder: filtered }
    });
    if (session.user.tenantId) {
      await logSettingsChange({
        tenantId: session.user.tenantId,
        userId: session.user.id,
        area: "MENU_ORDER",
        summary: "Menü sırası tüm şirketlere uygulandı",
        changes: { menuOrder: filtered },
      });
    }
  } else {
    // Tek şirkete uygula
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { menuOrder: menuOrderStr },
    });

    // AUDIT LOG
    await logSystem({
      tenantId: tenantId!,
      userId: session.user.id,
      type: "AUDIT",
      level: "BASIC",
      data: { action: "UPDATE_MENU_ORDER", tenantId, menuOrder: filtered }
    });
    await logSettingsChange({
      tenantId: tenantId!,
      userId: session.user.id,
      area: "MENU_ORDER",
      summary: "Menü sırası güncellendi",
      changes: { menuOrder: filtered },
    });
  }

  return NextResponse.json({ success: true, menuOrder: filtered, applyToAll: !!applyToAll });
}
