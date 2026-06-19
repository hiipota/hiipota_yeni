import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const templates = await prisma.personnelMailTemplate.findMany({
    where: { tenantId: session.user.tenantId }
  });

  return NextResponse.json({ templates });
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  const { id, subject, body, isActive } = await req.json();

  const updated = await prisma.personnelMailTemplate.update({
    where: { id },
    data: { subject, body, isActive }
  });

  return NextResponse.json({ success: true, template: updated });
}
