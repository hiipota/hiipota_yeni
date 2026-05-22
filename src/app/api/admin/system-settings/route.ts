import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;
  const [tenant, globalSetting] = await Promise.all([
    (prisma.tenant as any).findUnique({
      where: { id: tenantId || "" },
      select: { heartbeatIntervalSeconds: true, settingsJson: true } as any
    }),
    (prisma as any).globalSetting.findUnique({ where: { id: "current" } })
  ]);

  let activeVersion = globalSetting?.appVersion || "v2.4.0-Premium";
  if (tenant?.settingsJson) {
    try {
      const parsed = JSON.parse(tenant.settingsJson);
      if (parsed.appVersion) {
        activeVersion = parsed.appVersion;
      }
    } catch (e) {}
  }

  return NextResponse.json({ 
    interval: globalSetting?.heartbeatInterval || tenant?.heartbeatIntervalSeconds || 30,
    appVersion: activeVersion,
    globalAiEnabled: globalSetting?.globalAiEnabled || false,
    globalAiProvider: globalSetting?.globalAiProvider || "",
    globalAiApiKey: globalSetting?.globalAiApiKey || "",
    globalAiModel: globalSetting?.globalAiModel || ""
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { interval, tenantId, appVersion, globalAiEnabled, globalAiProvider, globalAiApiKey, globalAiModel } = await req.json();
  
  try {
    const updateData: any = {};
    if (appVersion !== undefined) updateData.appVersion = appVersion;
    if (globalAiEnabled !== undefined) updateData.globalAiEnabled = globalAiEnabled;
    if (globalAiProvider !== undefined) updateData.globalAiProvider = globalAiProvider;
    if (globalAiApiKey !== undefined) updateData.globalAiApiKey = globalAiApiKey;
    if (globalAiModel !== undefined) updateData.globalAiModel = globalAiModel;

    if (Object.keys(updateData).length > 0) {
      await (prisma as any).globalSetting.upsert({
        where: { id: "current" },
        update: updateData,
        create: { id: "current", ...updateData }
      });
    }

    if (interval !== undefined) {
      // Save globally for Super Admin, and also to tenant for compatibility
      await (prisma as any).globalSetting.upsert({
        where: { id: "current" },
        update: { heartbeatInterval: interval },
        create: { id: "current", heartbeatInterval: interval }
      }).catch(() => {
        // Fallback to Raw SQL if column missing
        return prisma.$executeRawUnsafe(`UPDATE GlobalSetting SET heartbeatInterval = ${interval} WHERE id = 'current'`)
          .catch(() => prisma.$executeRawUnsafe(`ALTER TABLE GlobalSetting ADD COLUMN heartbeatInterval INTEGER DEFAULT 30`))
          .then(() => prisma.$executeRawUnsafe(`UPDATE GlobalSetting SET heartbeatInterval = ${interval} WHERE id = 'current'`));
      });

      const targetId = tenantId || (session.user as any).tenantId;
      if (targetId) {
        await (prisma.tenant as any).update({
          where: { id: targetId },
          data: { heartbeatIntervalSeconds: interval } as any
        }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Settings update error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
