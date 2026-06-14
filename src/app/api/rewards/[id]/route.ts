import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.role === "SUPER_ADMIN" ? undefined : session.user.tenantId;

    const record = await prisma.rewardRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false },
      include: {
        employee: { select: { id: true, firstName: true, lastName: true, departüment: true, title: true } },
        category: { select: { id: true, name: true } },
        givenBy: { select: { id: true, firstName: true, lastName: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true } }
      }
    });

    if (!record) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    if (session.user.role === "EMPLOYEE") {
      const emp = await prisma.employee.findUnique({ where: { email: session.user.email! } });
      if (emp?.id !== record.employeeId) {
        return NextResponse.json({ error: "Erixim engellendi" }, { status: 403 });
      }
    }

    return NextResponse.json(record);
  } catch (error: any) {
    console.error("Rewards GET [id] error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role === "EMPLOYEE") return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const tenantId = session.user.role === "SUPER_ADMIN" ? undefined : session.user.tenantId;

    const existing = await prisma.rewardRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false }
    });

    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    const record = await prisma.rewardRecord.update({
      where: { id: params.id },
      data: {
        categoryId: body.categoryId !== undefined ? body.categoryId : existing.categoryId,
        date: body.date ? new Date(body.date) : existing.date,
        description: body.description !== undefined ? body.description : existing.description,
        attachments: body.attachments ? JSON.stringify(body.attachments) : existing.attachments,
        givenById: body.givenById !== undefined ? body.givenById : existing.givenById,
        approvedById: body.approvedById !== undefined ? body.approvedById : existing.approvedById
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId: existing.tenantId,
      action: "UPDATE_REWARD_RECORD",
      details: `Ödül kaydıı güncellendi.`
    });

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    console.error("Rewards PUT error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role === "EMPLOYEE") return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.role === "SUPER_ADMIN" ? undefined : session.user.tenantId;

    const existing = await prisma.rewardRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false }
    });

    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    await prisma.rewardRecord.update({
      where: { id: params.id },
      data: { isDeleted: true }
    });

    await logActivity({
      userId: session.user.id,
      tenantId: existing.tenantId,
      action: "DELETE_REWARD_RECORD",
      details: `Ödül kaydıı silindi.`
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Rewards DELETE error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
