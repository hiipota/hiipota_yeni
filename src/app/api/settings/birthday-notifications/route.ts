import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { isTenantAdmin, resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const scope = resolveScopedTenantId(session, new URL(req.url).searchParams.get("tenantId"));
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: scope.tenantId },
    select: { birthdayNotifySettings: true },
  });
  if (!tenant) return NextResponse.json({ settings: {} });

  try {
    return NextResponse.json({ settings: JSON.parse(tenant.birthdayNotifySettings || "{}") });
  } catch {
    return NextResponse.json({ settings: {} });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isTenantAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tenantId, settings } = await req.json();
  const scope = resolveScopedTenantId(session, tenantId);
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  await prisma.tenant.update({
    where: { id: scope.tenantId },
    data: { birthdayNotifySettings: JSON.stringify(settings) },
  });

  return NextResponse.json({ success: true });
}
