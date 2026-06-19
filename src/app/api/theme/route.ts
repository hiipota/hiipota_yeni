import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const requestedTenantId = searchParams.get("tenantId");
  const session = await getServerSession(authOptions);

  try {
    let tenantId: string | null = null;

    if (requestedTenantId) {
      if (!session) {
        return NextResponse.json({ theme: null });
      }
      const scope = resolveScopedTenantId(session, requestedTenantId);
      if (!scope.ok) {
        return NextResponse.json({ error: scope.error }, { status: scope.status });
      }
      tenantId = scope.tenantId;
    } else if (session?.user?.tenantId) {
      tenantId = session.user.tenantId;
    }

    let tenant;
    if (tenantId) {
      tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { settingsJson: true },
      });
    } else {
      tenant = await prisma.tenant.findFirst({
        where: { isActive: true },
        select: { settingsJson: true },
      });
    }

    if (!tenant) {
      return NextResponse.json({ theme: null });
    }

    let parsed = {};
    try {
      parsed = JSON.parse(tenant.settingsJson || "{}");
    } catch (e) {}

    return NextResponse.json({ theme: (parsed as any).theme || null });
  } catch (error) {
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
