import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenantId") || session.user.tenantId;

  // Global + Tenant specific templates
  const templates = await prisma.assetMailTemplate.findMany({
    where: {
      OR: [
        { tenantId: null },
        { tenantId: tenantId }
      ]
    }
  });

  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { type, subject, body: templateBody, tenantId: bodyTenantId } = body;

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const tenantId = isSuperAdmin ? (bodyTenantId || null) : session.user.tenantId;

  try {
    const template = await prisma.assetMailTemplate.upsert({
      where: {
        tenantId_type: {
          tenantId: tenantId,
          type: type
        }
      },
      update: {
        subject,
        body: templateBody
      },
      create: {
        tenantId,
        type,
        subject,
        body: templateBody
      }
    });

    return NextResponse.json({ success: true, template });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
