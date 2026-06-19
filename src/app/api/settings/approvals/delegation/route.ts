
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;

  const delegations = await prisma.approvalDelegation.findMany({
    where: { tenantId },
    include: {
      fromEmployee: { select: { id: true, firstName: true, lastName: true } },
      toEmployee: { select: { id: true, firstName: true, lastName: true } }
    }
  });

  const employees = await prisma.employee.findMany({
    where: { tenantId, employmentStatus: 'ACTIVE' },
    select: { id: true, firstName: true, lastName: true, title: true }
  });

  return NextResponse.json({ delegations, employees });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId;
  const body = await req.json();

  const delegation = await prisma.approvalDelegation.create({
    data: {
      tenantId,
      fromEmployeeId: body.fromEmployeeId,
      toEmployeeId: body.toEmployeeId,
      startDate: new Date(body.startDate),
      endDate: new Date(body.endDate),
      isActive: true
    }
  });

  return NextResponse.json(delegation);
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.approvalDelegation.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
