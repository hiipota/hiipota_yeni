import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const paramTenantId = searchParams.get("tenantId");
  let tenantId = session.user.tenantId;

  if (session.user.role === "SUPER_ADMIN" && paramTenantId) {
    tenantId = paramTenantId;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  try {
    const departments = await prisma.employee.findMany({
      where: { tenantId },
      distinct: ['department'],
      select: { department: true }
    });

    const positions = await prisma.employee.findMany({
      where: { tenantId },
      distinct: ['title'],
      select: { title: true }
    });

    return NextResponse.json({
      departments: departments.map(d => d.department).filter(Boolean),
      positions: positions.map(p => p.title).filter(Boolean)
    });
  } catch (error) {
    console.error("Org Data GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
