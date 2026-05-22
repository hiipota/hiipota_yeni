import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const { searchParams } = req.nextUrl;
  const tenantId = isSuperAdmin ? searchParams.get("tenantId") : session.user.tenantId;

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;

  const reviews = await prisma.performanceReview.findMany({
    where,
    include: {
      employee: { select: { firstName: true, lastName: true, department: true, title: true } },
      reviewer: { select: { firstName: true, lastName: true } },
      tenant: { select: { name: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ reviews });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { employeeId, period } = body;
  const tenantId = session.user.role === "SUPER_ADMIN" ? body.tenantId : session.user.tenantId;

  if (!employeeId || !period || !tenantId) {
    return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
  }

  // Reviewer olarak mevcut kullanıcıyı ata (veya admin)
  // Demo için super admin ise kendini atar, değilse yetkili kişiyi
  const reviewer = await prisma.employee.findFirst({ where: { tenantId } }); // Demo için ilk çalışanı reviewer yapalım

  const review = await prisma.performanceReview.create({
    data: {
      tenantId,
      employeeId,
      reviewerId: reviewer?.id || employeeId, // Fallback
      period,
      status: "DRAFT"
    }
  });

  return NextResponse.json({ success: true, review });
}
