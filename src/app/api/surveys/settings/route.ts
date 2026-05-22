import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tid = new URL(req.url).searchParams.get("tenantId") || (session.user as any).tenantId;
  const isSuperAdmin = (session.user as any).role === "SUPER_ADMIN";

  // Fetch templates: Global defaults + Tenant overrides
  const templates = await (prisma as any).surveyMailTemplate.findMany({
    where: {
      OR: [
        { tenantId: null },
        { tenantId: tid }
      ]
    },
    orderBy: { createdAt: "asc" }
  });

  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role;
  if (role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tenantId, type, subject, body } = await req.json();

  if (!type || !subject || !body) {
    return NextResponse.json({ error: "Eksik alanlar" }, { status: 400 });
  }

  const result = await (prisma as any).surveyMailTemplate.upsert({
    where: {
      tenantId_type: {
        tenantId: tenantId || null,
        type: type
      }
    },
    update: { subject, body },
    create: { tenantId: tenantId || null, type, subject, body }
  });

  return NextResponse.json({ success: true, template: result });
}
