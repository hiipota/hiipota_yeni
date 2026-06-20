import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { assertResourceTenant, isTenantAdmin } from "@/lib/tenant-auth";
import { notifyMeetingCancelled } from "@/lib/mail-studio/event-mail";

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

    if (!assertResourceTenant(session, meeting.tenantId)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // RBAC: Check privacy
    const isUserAdmin = isTenantAdmin(session);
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

    const existingMeeting = await prisma.meeting.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!existingMeeting || existingMeeting.isDeleted) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    if (!assertResourceTenant(session, existingMeeting.tenantId)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // Check if participant update action
    if (body.updateParticipant && body.participantId) {
      const participant = existingMeeting.participants.find((p) => p.id === body.participantId);
      if (!participant) {
        return NextResponse.json({ error: "Katılımcı bulunamadı" }, { status: 404 });
      }

      const isUserAdmin = isTenantAdmin(session);
      const isSelf = participant.userId === session.user.id;
      const isOrganizer = existingMeeting.participants.some(
        (p) => p.userId === session.user.id && p.role === "ORGANIZER"
      );

      if (!isUserAdmin && !isOrganizer && !isSelf) {
        return NextResponse.json({ error: "Bu katılımcıyı güncelleme yetkiniz yok." }, { status: 403 });
      }

      const updatedPart = await prisma.meetingParticipant.update({
        where: { id: body.participantId },
        data: {
          reminderEnabled: body.reminderEnabled !== undefined ? body.reminderEnabled : undefined,
          attendance: body.attendance !== undefined ? body.attendance : undefined,
          attended: body.attended !== undefined ? body.attended : undefined,
        }
      });
      
      await prisma.meetingAuditLog.create({
        data: {
          meetingId: id,
          userId: session.user.id,
          action: "UPDATE_PARTICIPANT",
          details: `Katılımcı ayarları güncellendi: (Bildirim: ${updatedPart.reminderEnabled ? 'Açık' : 'Kapalı'}, Katılım: ${updatedPart.attendance})`,
        }
      });
      
      return NextResponse.json(updatedPart);
    }
    
    // Auth check: organizer or admin
    const isUserAdmin = isTenantAdmin(session);
    const isOrganizer = existingMeeting.participants.some(p => p.userId === session.user.id && p.role === "ORGANIZER");
    
    if (!isUserAdmin && !isOrganizer) {
      return NextResponse.json({ error: "Bu toplantıyı güncelleme yetkiniz yok." }, { status: 403 });
    }

    const existing = existingMeeting;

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
      include: {
        participants: {
          include: { user: { select: { email: true } } },
        },
      },
    });

    if (!existing || existing.isDeleted) {
      return NextResponse.json({ error: "Toplantı bulunamadı" }, { status: 404 });
    }

    if (!assertResourceTenant(session, existing.tenantId)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const isUserAdmin = isTenantAdmin(session);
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

    for (const p of existing.participants) {
      if (p.user?.email && p.userId !== session.user.id) {
        void notifyMeetingCancelled(existing.tenantId, p.user.email, {
          meetingId: id,
          title: existing.title,
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("DELETE meeting error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
