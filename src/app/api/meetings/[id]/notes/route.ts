import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notes = await prisma.meetingNote.findMany({
      where: { meetingId: params.id },
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            photoUrl: true,
          }
        }
      },
      orderBy: { orderNo: "asc" }
    });

    return NextResponse.json(notes);
  } catch (error: any) {
    console.error("GET notes error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: meetingId } = params;
    const body = await request.json();
    const { category, content, title, flag, assigneeId, deadline } = body;

    if (!content || content.trim() === "") {
      return NextResponse.json({ error: "Not içeriği boş olamaz" }, { status: 400 });
    }

    // Get count of existing notes to set orderNo
    const count = await prisma.meetingNote.count({ where: { meetingId } });

    const note = await prisma.meetingNote.create({
      data: {
        meetingId,
        category: category || "INFO",
        content,
        title,
        orderNo: count + 1,
        flag,
        assigneeId: assigneeId || null,
        deadline: deadline ? new Date(deadline) : null,
      },
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            photoUrl: true,
          }
        }
      }
    });

    // Audit Log
    await prisma.meetingAuditLog.create({
      data: {
        meetingId,
        userId: session.user.id,
        action: "ADD_NOTE",
        details: `Yeni not eklendi: [${category}] ${content.substring(0, 30)}...`,
      }
    });

    return NextResponse.json(note);
  } catch (error: any) {
    console.error("POST note error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { noteId, category, content, title, flag, assigneeId, deadline, status, orderNo, actionType, projectId } = body;

    const { id: meetingId } = params;

    // Handle re-ordering if actionType is "REORDER"
    if (actionType === "REORDER" && Array.isArray(body.notes)) {
      await prisma.$transaction(
        body.notes.map((n, index) => 
          prisma.meetingNote.update({
            where: { id: n.id },
            data: { orderNo: index + 1 }
          })
        )
      );
      return NextResponse.json({ success: true });
    }

    // Validate note exists
    const existing = await prisma.meetingNote.findUnique({
      where: { id: noteId }
    });

    if (!existing) {
      return NextResponse.json({ error: "Not bulunamadı" }, { status: 404 });
    }

    // Single-click Conversion to Gorev (Task)
    if (actionType === "CONVERT_TO_TASK") {
      let targetProjectId = projectId;
      
      const tenantId = session.user.tenantId;

      if (!targetProjectId) {
        // Find or create default project for tenant
        let defaultProject = await prisma.proje.findFirst({
          where: {
            sirket_id: tenantId,
            proje_adi: "Toplantı Aksiyonları"
          }
        });

        if (!defaultProject) {
          defaultProject = await prisma.proje.create({
            data: {
              sirket_id: tenantId,
              proje_adi: "Toplantı Aksiyonları",
              aciklama: "Toplantılardan otomatik oluşturulan aksiyon görevleri.",
              olusturucu_id: session.user.id,
              durum: "Aktif",
            }
          });
        }
        targetProjectId = defaultProject.id;
      }

      // Create Task
      const task = await prisma.gorev.create({
        data: {
          proje_id: targetProjectId,
          gorev_adi: title || existing.title || `Aksiyon: ${existing.content.substring(0, 40)}`,
          aciklama: existing.content,
          olusturan_id: session.user.id,
          durum: "Yapılacak",
          oncelik: flag === "URGENT" || existing.flag === "URGENT" ? "Yüksek" : "Orta",
          bitis_tarihi: deadline ? new Date(deadline) : existing.deadline,
        }
      });

      // Assign to user if note has assignee
      const finalAssigneeId = assigneeId || existing.assigneeId;
      if (finalAssigneeId) {
        await prisma.gorevAtama.create({
          data: {
            gorev_id: task.id,
            kullanici_id: finalAssigneeId
          }
        });
      }

      // Update the note with task ID
      const updatedNote = await prisma.meetingNote.update({
        where: { id: noteId },
        data: {
          convertedTaskId: task.id,
          flag: "Görev Oluşturuldu",
        },
        include: {
          assignee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              photoUrl: true,
            }
          }
        }
      });

      // Audit Log
      await prisma.meetingAuditLog.create({
        data: {
          meetingId,
          userId: session.user.id,
          action: "CONVERT_TASK",
          details: `Not göreve dönüştürüldü. Görev ID: ${task.id}`,
        }
      });

      return NextResponse.json({ note: updatedNote, taskId: task.id });
    }

    // Default Note Update
    const updated = await prisma.meetingNote.update({
      where: { id: noteId },
      data: {
        category: category !== undefined ? category : existing.category,
        content: content !== undefined ? content : existing.content,
        title: title !== undefined ? title : existing.title,
        flag: flag !== undefined ? flag : existing.flag,
        assigneeId: assigneeId !== undefined ? (assigneeId || null) : existing.assigneeId,
        deadline: deadline !== undefined ? (deadline ? new Date(deadline) : null) : existing.deadline,
        status: status !== undefined ? status : existing.status,
        orderNo: orderNo !== undefined ? orderNo : existing.orderNo,
      },
      include: {
        assignee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            photoUrl: true,
          }
        }
      }
    });

    // Audit Log
    await prisma.meetingAuditLog.create({
      data: {
        meetingId,
        userId: session.user.id,
        action: "UPDATE_NOTE",
        details: `Not güncellendi: ${updated.content.substring(0, 30)}...`,
      }
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("PUT note error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId");

    if (!noteId) {
      return NextResponse.json({ error: "Note ID required" }, { status: 400 });
    }

    const existing = await prisma.meetingNote.findUnique({
      where: { id: noteId }
    });

    if (!existing) {
      return NextResponse.json({ error: "Not bulunamadı" }, { status: 404 });
    }

    await prisma.meetingNote.delete({
      where: { id: noteId }
    });

    // Audit Log
    await prisma.meetingAuditLog.create({
      data: {
        meetingId: params.id,
        userId: session.user.id,
        action: "DELETE_NOTE",
        details: `Not silindi: ${existing.content.substring(0, 30)}...`,
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE note error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
