import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session || !session.user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name, type } = await req.json();

  if (!name || !type) {
    return NextResponse.json({ error: "Missing name or type" }, { status: 400 });
  }

  // Zaten var mı kontrol et
  const existing = await prisma.customFieldDefinition.findFirst({
    where: {
      tenantId: session.user.tenantId,
      name: { equals: name }
    }
  });

  if (existing) {
    return NextResponse.json({ success: true, message: "Field already exists" });
  }

  const field = await prisma.customFieldDefinition.create({
    data: {
      tenantId: session.user.tenantId,
      name,
      type: type as any,
    }
  });

  return NextResponse.json({ success: true, field });
}
