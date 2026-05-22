import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tid = new URL(req.url).searchParams.get("tenantId");
  if (!tid) return NextResponse.json({ settings: {} });

  const tenant = await prisma.tenant.findUnique({ where: { id: tid }, select: { birthdayNotifySettings: true } });
  if (!tenant) return NextResponse.json({ settings: {} });

  try {
    return NextResponse.json({ settings: JSON.parse(tenant.birthdayNotifySettings) });
  } catch {
    return NextResponse.json({ settings: {} });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tenantId, settings } = await req.json();
  if (!tenantId) return NextResponse.json({ error: "tenantId required" }, { status: 400 });

  await prisma.tenant.update({
    where: { id: tenantId },
    data: { birthdayNotifySettings: JSON.stringify(settings) },
  });

  return NextResponse.json({ success: true });
}
