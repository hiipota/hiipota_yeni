import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    let positions = await prisma.position.findMany({
      where: { tenantId, isActive: true },
      orderBy: { name: "asc" },
    });

    if (positions.length === 0) {
      // Fallback to GLOBAL defaults
      positions = await prisma.position.findMany({
        where: { tenantId: "GLOBAL", isActive: true },
        orderBy: { name: "asc" },
      });
      if (positions.length === 0) {
        const defaultArray = ["Uzman","Müdür","Direktör","Stajyer","Genel Müdür","Asistan"];
        positions = defaultArray.map(p => ({ id: p, name: p, tenantId }));
      }
    }

    return NextResponse.json({ positions });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN"];
    if (!session || !MANAGE_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const scope = resolveScopedTenantId(session, body.tenantId);
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    if (!body.name) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const position = await prisma.position.create({
      data: {
        tenantId,
        name: body.name,
        level: body.level || 1,
        isActive: true,
      },
    });

    return NextResponse.json({ success: true, position });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}


export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN"];
    if (!session || !MANAGE_ROLES.includes(session.user.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    // Validate tenant ownership unless SUPER_ADMIN deleting global
    const record = await prisma.position.findUnique({ where: { id } });
    if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });

    if (session.user.role !== "SUPER_ADMIN" && record.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    // Attempt to delete (might fail if in use by employees due to relation constraint)
    try {
      await prisma.position.delete({ where: { id } });
    } catch (e) {
      return NextResponse.json({ error: "Silinemedi. Bu kayıt bir personele atanmış olabilir." }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
