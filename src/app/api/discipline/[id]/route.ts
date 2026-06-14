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

    const record = await prisma.disciplineRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false },
      include: {
        employee: { select: { id: true, firstName: true, lastName: true, departüment: true, title: true } },
        category: { select: { id: true, name: true } },
        defenseRequest: true
      }
    });

    if (!record) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    // Personel kontrolü
    if (session.user.role === "EMPLOYEE") {
      const emp = await prisma.employee.findUnique({ where: { email: session.user.email! } });
      if (emp?.id !== record.employeeId) {
        return NextResponse.json({ error: "Erixim engellendi" }, { status: 403 });
      }
    }

    return NextResponse.json(record);
  } catch (error: any) {
    console.error("Discipline GET [id] error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role === "EMPLOYEE") return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const tenantId = session.user.role === "SUPER_ADMIN" ? undefined : session.user.tenantId;

    const existing = await prisma.disciplineRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false }
    });

    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    const record = await prisma.disciplineRecord.update({
      where: { id: params.id },
      data: {
        categoryId: body.categoryId !== undefined ? body.categoryId : existing.categoryId,
        incidentDate: body.incidentDate ? new Date(body.incidentDate) : existing.incidentDate,
        incidentTime: body.incidentTime !== undefined ? body.incidentTime : existing.incidentTime,
        location: body.location !== undefined ? body.location : existing.location,
        description: body.description !== undefined ? body.description : existing.description,
        rootCause: body.rootCause !== undefined ? body.rootCause : existing.rootCause,
        witnesses: body.witnesses !== undefined ? body.witnesses : existing.witnesses,
        attachments: body.attachments ? JSON.stringify(body.attachments) : existing.attachments,
        status: body.status !== undefined ? body.status : existing.status,
        decision: body.decision !== undefined ? body.decision : existing.decision,
        isSensitive: body.isSensitive !== undefined ? body.isSensitive : existing.isSensitive,
        impactScore: body.impactScore !== undefined ? body.impactScore : existing.impactScore
      }
    });

    await logActivity({
      userId: session.user.id,
      tenantId: existing.tenantId,
      action: "UPDATE_DISCIPLINE_RECORD",
      details: `Disiplin kaydıı güncellendi: ${existing.recordNumber}`
    });

    return NextResponse.json({ success: true, record });
  } catch (error: any) {
    console.error("Discipline PUT error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role === "EMPLOYEE") return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.role === "SUPER_ADMIN" ? undefined : session.user.tenantId;

    const existing = await prisma.disciplineRecord.findUnique({
      where: { id: params.id, tenantId, isDeleted: false }
    });

    if (!existing) return NextResponse.json({ error: "Kayıt bulunamadı" }, { status: 404 });

    // Soft delete
    await prisma.disciplineRecord.update({
      where: { id: params.id },
      data: { isDeleted: true }
    });

    await logActivity({
      userId: session.user.id,
      tenantId: existing.tenantId,
      action: "DELETE_DISCIPLINE_RECORD",
      details: `Disiplin kaydıı silindi: ${existing.recordNumber}`
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Discipline DELETE error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
