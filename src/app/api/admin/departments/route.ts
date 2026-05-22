import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const tenantId = searchParams.get("tenantId") || session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    const departments = await prisma.department.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ departments });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const tenantId = body.tenantId || session.user.tenantId;

    if (!tenantId || !body.name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const department = await prisma.department.create({
      data: {
        tenantId,
        name: body.name,
        code: body.code,
        managerId: body.managerId,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, department });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
