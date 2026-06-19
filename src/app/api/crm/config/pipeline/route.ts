import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = (session.user as any).tenantId;

  try {
    const stages = await (prisma as any).crmPipelineStage.findMany({
      where: { tenantId },
      orderBy: { order: 'asc' }
    });
    return NextResponse.json(stages);
  } catch (error) {
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  const tenantId = (session.user as any).tenantId;
  const stages = await req.json();

  try {
    // Delete existing stages for tenant
    await (prisma as any).crmPipelineStage.deleteMany({
      where: { tenantId }
    });

    // Create new stages
    const created = await (prisma as any).crmPipelineStage.createMany({
      data: stages.map((s: any, idx: number) => ({
        tenantId,
        name: s.name,
        color: s.color,
        order: idx
      }))
    });

    return NextResponse.json(created);
  } catch (error) {
    return NextResponse.json({ error: (error as any).message }, { status: 500 });
  }
}
