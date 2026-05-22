import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";

/** POST /api/admin/tenants/bulk-modules */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { modules, action = "ACTIVATE" } = await req.json(); // modules: ["leave", "overtime"]
    if (!Array.isArray(modules)) return NextResponse.json({ error: "Geçersiz modül listesi" }, { status: 400 });

    const tenants = await prisma.tenant.findMany({ select: { id: true, activeModules: true } });
    
    const updates = tenants.map(t => {
      let currentModules: string[] = [];
      try { currentModules = JSON.parse(t.activeModules || "[]"); } catch { currentModules = []; }

      let nextModules: string[];
      if (action === "ACTIVATE") {
        nextModules = Array.from(new Set([...currentModules, ...modules]));
      } else {
        nextModules = currentModules.filter(m => !modules.includes(m));
      }

      return prisma.tenant.update({
        where: { id: t.id },
        data: { activeModules: JSON.stringify(nextModules) }
      });
    });

    await Promise.all(updates);

    await logSystem({
      tenantId: "system",
      userId: session.user.id,
      type: "AUDIT",
      level: "DETAILED",
      data: { action: "BULK_MODULE_UPDATE", modules, bulkAction: action, tenantCount: tenants.length }
    });

    return NextResponse.json({ 
      success: true, 
      message: `${tenants.length} şirkete modül güncellendi.` 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
