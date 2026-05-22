import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  // Tenant id'ye göre veya global (tenantId: null) şablonları getir
  const templates = await prisma.workflowEmailTemplate.findMany({
    where: {
      OR: [
        { tenantId: session.user.tenantId },
        { tenantId: null }
      ]
    },
    orderBy: { updatedAt: 'desc' }
  });

  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { type, subject, body: emailBody } = body;

  // Şirket Admin sadece kendi şirketi için kaydedebilir
  // Süper Admin tenantId göndermezse GLOBAL kaydeder
  const tenantId = session.user.role === "SUPER_ADMIN" ? null : session.user.tenantId;

  const template = await prisma.workflowEmailTemplate.upsert({
    where: {
      tenantId_type: {
        tenantId: tenantId as any,
        type
      }
    },
    update: {
      subject,
      body: emailBody
    },
    create: {
      tenantId: tenantId as string | null,
      type,
      subject,
      body: emailBody
    }
  });

  return NextResponse.json({ success: true, template });
}
