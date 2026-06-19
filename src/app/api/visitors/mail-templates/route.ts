import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const templates = await prisma.visitorMailTemplate.findMany({
      where: {
        OR: [
          { tenantId },
          { tenantId: null }
        ]
      },
      orderBy: { type: "asc" }
    });

    return NextResponse.json({ templates });
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const body = await req.json();

  try {
    const template = await prisma.visitorMailTemplate.upsert({
      where: {
        tenantId_type: {
          tenantId,
          type: body.type
        }
      },
      update: {
        subject: body.subject,
        body: body.body,
        isActive: body.isActive ?? true
      },
      create: {
        tenantId,
        type: body.type,
        subject: body.subject,
        body: body.body,
        isActive: body.isActive ?? true
      }
    });

    return NextResponse.json(template);
  } catch (error) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
