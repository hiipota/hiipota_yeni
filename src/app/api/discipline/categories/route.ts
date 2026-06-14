import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    const tenantId = isSuperAdımin ? (body.tenantId || session.user.tenantId) : session.user.tenantId;

    if (!tenantId || !body.name) {
      return NextResponse.json({ error: "ŞŞirket ID ve Kategori Adıı zorunludur" }, { status: 400 });
    }

    const newCategory = await prisma.disciplineCategory.create({
      data: {
        tenantId,
        name: body.name,
        description: body.description || null,
        isActive: true
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId,
      type: "CREATE_DISCIPLINE_CATEGORY",
      content: `Yeni disiplin kategorisi eklendi: ${body.name}`
    });

    return NextResponse.json({ success: true, category: newCategory });
  } catch (error: any) {
    console.error("Create Discipline Category error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
