import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  try {
    const tenants = await prisma.tenant.findMany({
      where: { isActive: true },
      select: { id: true, name: true, settingsJson: true, themeColor: true }
    });
    
    const data = tenants.map(t => {
      let parsed: any = {};
      try {
        parsed = JSON.parse(t.settingsJson || "{}");
      } catch (e) {}
      return {
        id: t.id,
        name: t.name,
        theme: parsed.theme || null,
        themeColor: t.themeColor
      };
    });

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("Theme matrix fetch error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { tenantIds, theme } = body;

    if (!Array.isArray(tenantIds) || tenantIds.length === 0) {
      return NextResponse.json({ error: "En az bir şirket seçmelisiniz." }, { status: 400 });
    }

    const tenants = await prisma.tenant.findMany({
      where: { id: { in: tenantIds } }
    });

    for (const tenant of tenants) {
      let settings: any = {};
      try {
        settings = JSON.parse(tenant.settingsJson || "{}");
      } catch (e) {}
      
      settings.theme = theme;
      
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: { 
          settingsJson: JSON.stringify(settings),
          themeColor: theme.light?.primary || tenant.themeColor
        }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Theme matrix update error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
