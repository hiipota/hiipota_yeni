const fs = require('fs');
const path = require('path');

const makeDir = (dir) => {
  if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
  }
};

const meetingsDir = path.join(__dirname, 'src', 'app', 'api', 'meetings');
const meetingIdDir = path.join(meetingsDir, '[id]');
const notesDir = path.join(meetingIdDir, 'notes');
const exportDir = path.join(meetingIdDir, 'export');

makeDir(meetingsDir);
makeDir(meetingIdDir);
makeDir(notesDir);
makeDir(exportDir);

// 1. API: src/app/api/meetings/route.ts
const routeContent = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tenantId = session.user.role === "SUPER_ADMIN" ? (searchParams.get("tenantId") || session.user.tenantId) : session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
    }

    // List meetings of tenant where isDeleted is false
    const meetings = await prisma.meeting.findMany({
      where: {
        tenantId,
        isDeleted: false,
      },
      include: {
        series: true,
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                photoUrl: true,
              }
            }
          }
        },
        agendaItems: true,
        checklistItems: true,
        _count: {
          select: {
            notes: true,
          }
        }
      },
      orderBy: {
        startTime: "desc",
      }
    });

    // RBAC Filter: If meeting is private, user must be a participant or an admin
    const isUserAdmin = session.user.role === "SUPER_ADMIN" || session.user.role === "ADMIN";
    const filteredMeetings = meetings.filter(m => {
      if (m.privacyLevel === "PUBLIC" || isUserAdmin) return true;
      return m.participants.some(p => p.userId === session.user.id);
    });

    return NextResponse.json(filteredMeetings);
  } catch (error: any) {
    console.error("GET meetings error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { 
      title, 
      purpose, 
      type, 
      startTime, 
      endTime, 
      locationType, 
      location, 
      onlineMeetingUrl,
      reminderSetting, 
      recurrenceRule, 
      templateName,
      externalParticipants, 
      attachments, 
      labels, 
      privacyLevel, 
      category,
      participants = [], // Array of userIds
      agendaItems = [], // Array of strings
      checklistItems = [] // Array of strings
    } = body;

    // Mandatory business rule 1: Toplantı amacı zorunlu alan olmalı.
    if (!purpose || purpose.trim() === "") {
      return NextResponse.json({ error: "Toplantı amacı girmek zorunludur." }, { status: 400 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
    }

    // Check if there is an agenda warning (Mandatory business rule 3)
    const hasAgenda = agendaItems.length > 0 || (body.agendaText && body.agendaText.trim() !== "");
    const agendaWarning = !hasAgenda ? "Gündem maddesi girmediniz! Toplantı gündemsiz oluşturuldu." : null;

    // Create the meeting
    const newMeeting = await prisma.$transaction(async (tx) => {
      // Create series if regular and rule is specified
      let seriesId = null;
      if (type === "REGULAR" && recurrenceRule && recurrenceRule !== "NONE") {
        const series = await tx.meetingSeries.create({
          data: {
            tenantId,
            title: title + " Serisi",
            recurrenceRule,
          }
        });
        seriesId = series.id;
      }

      const meeting = await tx.meeting.create({
        data: {
          tenantId,
          seriesId,
          title,
          purpose,
          type,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          locationType,
          location,
          onlineMeetingUrl,
          reminderSetting,
          recurrenceRule: type === "REGULAR" ? recurrenceRule : "NONE",
          templateName,
          externalParticipants: externalParticipants ? JSON.stringify(externalParticipants) : "[]",
          attachments: attachments ? JSON.stringify(attachments) : "[]",
          labels: labels || "",
          privacyLevel: privacyLevel || "PUBLIC",
          category,
        }
      });

      // Add organizer
      await tx.meetingParticipant.create({
        data: {
          meetingId: meeting.id,
          userId: session.user.id,
          role: "ORGANIZER",
          attendance: "ACCEPTED",
          attended: true,
        }
      });

      // Add other participants
      const otherUserIds = participants.filter((id: string) => id !== session.user.id);
      for (const uid of otherUserIds) {
        await tx.meetingParticipant.create({
          data: {
            meetingId: meeting.id,
            userId: uid,
            role: "ATTENDEE",
            attendance: "PENDING",
          }
        });
      }

      // Add agenda items
      for (let i = 0; i < agendaItems.length; i++) {
        await tx.meetingAgendaItem.create({
          data: {
            meetingId: meeting.id,
            title: agendaItems[i],
            orderNo: i + 1,
          }
        });
      }

      // Add checklists
      for (let i = 0; i < checklistItems.length; i++) {
        await tx.meetingChecklistItem.create({
          data: {
            meetingId: meeting.id,
            itemText: checklistItems[i],
          }
        });
      }

      // Create Audit Log
      await tx.meetingAuditLog.create({
        data: {
          meetingId: meeting.id,
          userId: session.user.id,
          action: "CREATE",
          details: `Toplantı oluşturuldu.${agendaWarning ? ' Uyarı: ' + agendaWarning : ''}`,
        }
      });

      return meeting;
    });

    return NextResponse.json({ meeting: newMeeting, warning: agendaWarning });
  } catch (error: any) {
    console.error("POST meeting error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

fs.writeFileSync(path.join(meetingsDir, 'route.ts'), routeContent, 'utf8');

// 2. API: src/app/api/meetings/[id]/route.ts
const idRouteContent = `import { getServerSession } from "next-auth";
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

    const { id } = params;

    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: {
        series: true,
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                photoUrl: true,
              }
            }
          }
        },
        agendaItems: true,
        checklistItems: true,
        notes: {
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
          orderBy: {
            orderNo: "asc"
          }
        },
        auditLogs: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: {
            createdAt: "desc"
          }
        }
      }
    });

    if (!meeting || meeting.isDeleted) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    // RBAC: Check privacy
    const isUserAdmin = session.user.role === "SUPER_ADMIN" || session.user.role === "ADMIN";
    const isParticipant = meeting.participants.some(p => p.userId === session.user.id);
    if (meeting.privacyLevel === "PRIVATE" && !isUserAdmin && !isParticipant) {
      return NextResponse.json({ error: "Bu gizli toplantıyı görme yetkiniz yok." }, { status: 403 });
    }

    return NextResponse.json(meeting);
  } catch (error: any) {
    console.error("GET meeting error:", error);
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

    const { id } = params;
    const body = await request.json();
    
    // Check if meeting exists
    const existing = await prisma.meeting.findUnique({
      where: { id },
      include: { participants: true }
    });

    if (!existing || existing.isDeleted) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    // Auth check: organizer or admin
    const isUserAdmin = session.user.role === "SUPER_ADMIN" || session.user.role === "ADMIN";
    const isOrganizer = existing.participants.some(p => p.userId === session.user.id && p.role === "ORGANIZER");
    
    if (!isUserAdmin && !isOrganizer) {
      return NextResponse.json({ error: "Bu toplantıyı güncelleme yetkiniz yok." }, { status: 403 });
    }

    const { 
      title, 
      purpose, 
      status, 
      startTime, 
      endTime, 
      locationType, 
      location, 
      onlineMeetingUrl,
      reminderSetting, 
      privacyLevel, 
      category,
      durationMinutes,
      healthScore,
      participants, // userIds
      agendaItems, // Array of { id?, title, orderNo, completed }
      checklistItems // Array of { id?, itemText, completed }
    } = body;

    if (purpose && purpose.trim() === "") {
      return NextResponse.json({ error: "Toplantı amacı boş bırakılamaz." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      // Update basic fields
      const meeting = await tx.meeting.update({
        where: { id },
        data: {
          title: title !== undefined ? title : existing.title,
          purpose: purpose !== undefined ? purpose : existing.purpose,
          status: status !== undefined ? status : existing.status,
          startTime: startTime ? new Date(startTime) : existing.startTime,
          endTime: endTime ? new Date(endTime) : existing.endTime,
          locationType: locationType !== undefined ? locationType : existing.locationType,
          location: location !== undefined ? location : existing.location,
          onlineMeetingUrl: onlineMeetingUrl !== undefined ? onlineMeetingUrl : existing.onlineMeetingUrl,
          reminderSetting: reminderSetting !== undefined ? reminderSetting : existing.reminderSetting,
          privacyLevel: privacyLevel !== undefined ? privacyLevel : existing.privacyLevel,
          category: category !== undefined ? category : existing.category,
          durationMinutes: durationMinutes !== undefined ? durationMinutes : existing.durationMinutes,
          healthScore: healthScore !== undefined ? healthScore : existing.healthScore,
        }
      });

      // Update participants if provided
      if (participants) {
        // Delete participants who are not organizer
        await tx.meetingParticipant.deleteMany({
          where: {
            meetingId: id,
            role: { not: "ORGANIZER" }
          }
        });

        // Add new participants
        const otherUserIds = participants.filter((uid: string) => uid !== session.user.id);
        for (const uid of otherUserIds) {
          await tx.meetingParticipant.create({
            data: {
              meetingId: id,
              userId: uid,
              role: "ATTENDEE",
              attendance: "PENDING",
            }
          });
        }
      }

      // Update agenda items
      if (agendaItems) {
        // Delete old agenda items
        await tx.meetingAgendaItem.deleteMany({ where: { meetingId: id } });
        // Insert new ones
        for (let i = 0; i < agendaItems.length; i++) {
          await tx.meetingAgendaItem.create({
            data: {
              meetingId: id,
              title: agendaItems[i].title,
              orderNo: i + 1,
              completed: agendaItems[i].completed || false,
            }
          });
        }
      }

      // Update checklist items
      if (checklistItems) {
        await tx.meetingChecklistItem.deleteMany({ where: { meetingId: id } });
        for (let i = 0; i < checklistItems.length; i++) {
          await tx.meetingChecklistItem.create({
            data: {
              meetingId: id,
              itemText: checklistItems[i].itemText,
              completed: checklistItems[i].completed || false,
            }
          });
        }
      }

      // Audit Log
      await tx.meetingAuditLog.create({
        data: {
          meetingId: id,
          userId: session.user.id,
          action: "UPDATE",
          details: `Toplantı güncellendi. Yeni Durum: ${status || existing.status}`,
        }
      });

      return meeting;
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("PUT meeting error:", error);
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

    const { id } = params;

    const existing = await prisma.meeting.findUnique({
      where: { id },
      include: { participants: true }
    });

    if (!existing || existing.isDeleted) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    const isUserAdmin = session.user.role === "SUPER_ADMIN" || session.user.role === "ADMIN";
    const isOrganizer = existing.participants.some(p => p.userId === session.user.id && p.role === "ORGANIZER");

    if (!isUserAdmin && !isOrganizer) {
      return NextResponse.json({ error: "Bu toplantıyı silme yetkiniz yok." }, { status: 403 });
    }

    // Soft delete
    await prisma.meeting.update({
      where: { id },
      data: { isDeleted: true }
    });

    // Audit Log
    await prisma.meetingAuditLog.create({
      data: {
        meetingId: id,
        userId: session.user.id,
        action: "DELETE",
        details: "Toplantı arşivlendi (soft delete).",
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE meeting error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

fs.writeFileSync(path.join(meetingIdDir, 'route.ts'), idRouteContent, 'utf8');

// 3. API: src/app/api/meetings/[id]/notes/route.ts
const notesRouteContent = `import { getServerSession } from "next-auth";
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
`;

fs.writeFileSync(path.join(notesDir, 'route.ts'), notesRouteContent, 'utf8');

// 4. API: src/app/api/meetings/[id]/export/route.ts
const exportRouteContent = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = params;
    const body = await request.json();
    const { type } = body; // "email"

    const meeting = await prisma.meeting.findUnique({
      where: { id },
      include: {
        participants: {
          include: {
            user: true
          }
        },
        agendaItems: true,
        notes: {
          include: {
            assignee: true
          }
        }
      }
    });

    if (!meeting) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    if (type === "email") {
      // Build summary email html content
      const decisions = meeting.notes.filter(n => n.category === "DECISION");
      const actions = meeting.notes.filter(n => n.category === "ACTION");
      const risks = meeting.notes.filter(n => n.category === "RISK");
      const others = meeting.notes.filter(n => n.category !== "DECISION" && n.category !== "ACTION" && n.category !== "RISK");

      let html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background-color:#ffffff;">
          <h2 style="color: #4f46e5; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; text-transform: uppercase; font-weight: 900; font-style: italic;">
            Toplantı Özeti: \${meeting.title}
          </h2>
          <p><strong>Tarih:</strong> \${new Date(meeting.startTime).toLocaleString("tr-TR")}</p>
          <p><strong>Toplantı Amacı:</strong> \${meeting.purpose}</p>
          
          <h3 style="color:#1e293b; margin-top:24px; border-bottom: 1px solid #f1f5f9;">Gündem Maddeleri</h3>
          <ul>
            \${meeting.agendaItems.map(a => \\\`<li>\\\${a.title} \\\${a.completed ? '(Tamamlandı)' : ''}</li>\\\`).join('')}
          </ul>

          \${decisions.length > 0 ? \\\`
            <h3 style="color:#059669; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Alınan Kararlar</h3>
            <table style="width:100%; border-collapse: collapse;">
              \\\${decisions.map(d => \\\`
                <tr style="border-bottom: 1px solid #f1f5f9;">
                  <td style="padding: 8px 0;"><strong>\\\${d.title || 'Karar'}:</strong> \\\${d.content}</td>
                </tr>
              \\\`).join('')}
            </table>
          \\\` : ''}

          \${actions.length > 0 ? \\\`
            <h3 style="color:#2563eb; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Oluşturulan Aksiyonlar</h3>
            <table style="width:100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color:#f8fafc;">
                  <th style="padding:8px; border:1px solid #e2e8f0;">Aksiyon</th>
                  <th style="padding:8px; border:1px solid #e2e8f0;">Sorumlu</th>
                  <th style="padding:8px; border:1px solid #e2e8f0;">Son Tarih</th>
                </tr>
              </thead>
              <tbody>
                \\\${actions.map(a => \\\`
                  <tr>
                    <td style="padding:8px; border:1px solid #e2e8f0;">\\\${a.content}</td>
                    <td style="padding:8px; border:1px solid #e2e8f0;">\\\${a.assignee ? \\\`\\\${a.assignee.firstName} \\\${a.assignee.lastName}\\\` : 'Atanmamış'}</td>
                    <td style="padding:8px; border:1px solid #e2e8f0;">\\\${a.deadline ? new Date(a.deadline).toLocaleDateString("tr-TR") : '-'}</td>
                  </tr>
                \\\`).join('')}
              </tbody>
            </table>
          \\\` : ''}

          \${risks.length > 0 ? \\\`
            <h3 style="color:#dc2626; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Kritik Riskler ve Engeller</h3>
            <ul>
              \\\${risks.map(r => \\\`<li><strong>\\\${r.title || 'Risk/Engel'}:</strong> \\\${r.content} \\\${r.flag ? \\\`[\\\${r.flag}]\\\` : ''}</li>\\\`).join('')}
            </ul>
          \\\` : ''}

          \${others.length > 0 ? \\\`
            <h3 style="color:#475569; margin-top:24px; border-bottom: 1px solid #e2e8f0; padding-bottom: 5px;">Toplantı Notları</h3>
            <ul>
              \\\${others.map(o => \\\`<li><strong>[\\\${o.category}]:</strong> \\\${o.content}</li>\\\`).join('')}
            </ul>
          \\\` : ''}
          
          <div style="margin-top:30px; padding-top:20px; border-top:1px solid #e2e8f0; font-size:11px; color:#64748b; text-align:center; font-style:italic;">
            Bu e-posta Hiipota Toplantı Yönetim Sistemi tarafından otomatik olarak gönderilmiştir.
          </div>
        </div>
      `;

      // Get email list of all participants
      const emails = meeting.participants
        .map(p => p.user.email)
        .filter(Boolean);

      if (emails.length === 0) {
        return NextResponse.json({ error: "E-posta gönderilecek katılımcı bulunamadı." }, { status: 400 });
      }

      // Send to all emails
      for (const email of emails) {
        await sendMail(
          email,
          `Toplantı Özeti: ${meeting.title}`,
          html,
          meeting.tenantId
        );
      }

      // Audit Log
      await prisma.meetingAuditLog.create({
        data: {
          meetingId: id,
          userId: session.user.id,
          action: "EXPORT_MAIL",
          details: `Toplantı özeti ${emails.length} katılımcıya e-posta ile gönderildi.`,
        }
      });

      return NextResponse.json({ success: true, count: emails.length });
    }

    return NextResponse.json({ error: "Unsupported export type" }, { status: 400 });
  } catch (error: any) {
    console.error("Export error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

fs.writeFileSync(path.join(exportDir, 'route.ts'), exportRouteContent, 'utf8');

console.log("All API files created successfully!");
