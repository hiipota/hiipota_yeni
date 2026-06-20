import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SYSTEM_MAIL_TENANT_ID } from "@/lib/mail-catalog";
import { getMailModuleDef, listVisibleMailModules } from "@/lib/mail-studio/registry";
import { canManageMailStudio, isSuperAdmin } from "@/lib/mail-studio/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenant = session.user.tenantId
      ? await prisma.tenant.findUnique({
          where: { id: session.user.tenantId },
          select: { activeModules: true },
        })
      : null;

    const activeModules: string[] = tenant?.activeModules
      ? JSON.parse(tenant.activeModules as string)
      : [];
    const modules = listVisibleMailModules(activeModules, isSuperAdmin(session));

    return NextResponse.json({ modules });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
