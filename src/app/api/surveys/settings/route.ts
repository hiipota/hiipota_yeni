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
  const tid = scope.tenantId;

  const templates = await (prisma as any).surveyMailTemplate.findMany({
    where: {
      OR: [{ tenantId: null }, { tenantId: tid }],
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isTenantAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tenantId, type, subject, body } = await req.json();

  if (!type || !subject || !body) {
    return NextResponse.json({ error: "Eksik alanlar" }, { status: 400 });
  }

  const scope = resolveScopedTenantId(session, tenantId);
  if (!scope.ok) {
    return NextResponse.json({ error: scope.error }, { status: scope.status });
  }

  const scopedTenantId = session.user.role === "SUPER_ADMIN" ? (tenantId || null) : scope.tenantId;

  const result = await (prisma as any).surveyMailTemplate.upsert({
    where: {
      tenantId_type: {
        tenantId: scopedTenantId,
        type: type,
      },
    },
    update: { subject, body },
    create: { tenantId: scopedTenantId, type, subject, body },
  });

  return NextResponse.json({ success: true, template: result });
}
