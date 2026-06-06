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

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userRole = session.user.role;
    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    if (!isAuthorized) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const { id } = params;
    const body = await req.json();
    const { name } = body;
    if (!name) return NextResponse.json({ error: "Kategori adı gerekli" }, { status: 400 });

    const category = await prisma.procedureCategory.findUnique({ where: { id } });
    if (!category) return NextResponse.json({ error: "Kategori bulunamadı" }, { status: 404 });

    // Validate tenant ownership
    if (session.user.role !== "SUPER_ADMIN" && category.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const slug = slugify(name);
    const updated = await prisma.procedureCategory.update({
      where: { id },
      data: { name, slug }
    });

    return NextResponse.json(updated);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userRole = session.user.role;
    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    if (!isAuthorized) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const { id } = params;
    const category = await prisma.procedureCategory.findUnique({ where: { id } });
    if (!category) return NextResponse.json({ error: "Kategori bulunamadı" }, { status: 404 });

    if (session.user.role !== "SUPER_ADMIN" && category.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    await prisma.procedureCategory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
