import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = req.nextUrl;
  const employeeId = searchParams.get("employeeId");
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  const where: any = {};
  if (tenantId) where.tenantId = tenantId;
  if (employeeId) where.employeeId = employeeId;

  const goals = await prisma.performanceGoal.findMany({
    where,
    orderBy: { createdAt: "desc" }
  });

  return NextResponse.json({ goals });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const tenantId = session.user.role === "SUPER_ADMIN" ? body.tenantId : session.user.tenantId;

  if (!body.employeeId || !body.title || !tenantId) {
    return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
  }

  const goal = await prisma.performanceGoal.create({
    data: {
      tenantId,
      employeeId: body.employeeId,
      title: body.title,
      description: body.description,
      weight: parseInt(body.weight || "10"),
      progress: 0,
      status: "ACTIVE"
    }
  });

  return NextResponse.json({ success: true, goal });
}
