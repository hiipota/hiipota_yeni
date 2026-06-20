import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { isTenantAdmin, resolveScopedTenantId } from "@/lib/tenant-auth";
import { notifyMeetingInvite } from "@/lib/mail-studio/event-mail";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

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
    const isUserAdmin = isTenantAdmin(session);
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

    const scope = resolveScopedTenantId(session, body.tenantId);
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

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

    const participantUsers = await prisma.user.findMany({
      where: { id: { in: participants.filter((id: string) => id !== session.user.id) } },
      select: { email: true },
    });
    for (const pu of participantUsers) {
      if (pu.email) {
        void notifyMeetingInvite(tenantId, pu.email, {
          meetingId: newMeeting.id,
          title,
          startTime: new Date(startTime),
          endTime: new Date(endTime),
          location: location || onlineMeetingUrl || "",
          organizerName: session.user.name || undefined,
        });
      }
    }

    return NextResponse.json({ meeting: newMeeting, warning: agendaWarning });
  } catch (error: any) {
    console.error("POST meeting error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
