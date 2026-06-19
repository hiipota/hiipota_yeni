import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { MANAGE_ROLES, resolveScopedTenantId } from "@/lib/tenant-auth";

function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    const categories = await prisma.procedureCategory.findMany({
      where: { tenantId },
      orderBy: { name: "asc" }
    });

    return NextResponse.json(categories);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userRole = session.user.role;
    const authorizedModules = Array.isArray((session.user as any).authorizedModules)
      ? (session.user as any).authorizedModules
      : [];
    const isAuthorized =
      MANAGE_ROLES.includes(userRole as (typeof MANAGE_ROLES)[number]) ||
      authorizedModules.includes("procedures");

    if (!isAuthorized) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const body = await req.json();
    const { name } = body;
    if (!name) return NextResponse.json({ error: "Kategori adı gerekli" }, { status: 400 });

    const scope = resolveScopedTenantId(session, body.tenantId);
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    const slug = slugify(name);
    
    // Check duplication
    const existing = await prisma.procedureCategory.findUnique({
      where: {
        tenantId_slug: { tenantId, slug }
      }
    });

    if (existing) {
      return NextResponse.json({ error: "Bu kategori zaten mevcut" }, { status: 400 });
    }

    const category = await prisma.procedureCategory.create({
      data: {
        tenantId,
        name,
        slug
      }
    });

    return NextResponse.json(category);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
