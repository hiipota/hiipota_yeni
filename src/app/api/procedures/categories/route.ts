import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const tenantId = session.user.role === "SUPER_ADMIN" ? (searchParams.get("tenantId") || session.user.tenantId) : session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi eksik" }, { status: 400 });
    }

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
    // Super Admin, Company Admin or module manager can create categories
    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN" || ((session.user as any).isAlsoEmployee); // or check permissions
    // Yazar is also allowed to create categories? Yazar can create procedures, Prosedür Modül Yetkilisi creates categories.
    // Let's check: Prosedür Modül Yetkilisi: "Prosedür kategorileri oluşturma"
    // So Super Admin, Company Admin, Modül Yetkilisi can create categories.
    
    const body = await req.json();
    const { name } = body;
    if (!name) return NextResponse.json({ error: "Kategori adı gerekli" }, { status: 400 });

    const tenantId = userRole === "SUPER_ADMIN" ? (body.tenantId || session.user.tenantId) : session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi eksik" }, { status: 400 });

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
