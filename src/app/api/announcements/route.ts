import { NextResponse } from 'next/server';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastAnnouncementMails } from "@/lib/mail-studio/event-mail";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
    const queryTenantId = searchParams.get('tenantId');
    const targetTenantId = isSuperAdmin ? (queryTenantId || undefined) : session.user.tenantId;
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'PUBLISHED';
    const unread = searchParams.get('unread') === 'true';

    if (!isSuperAdmin && !session.user.tenantId) {
      return NextResponse.json({ error: 'Tenant ID required' }, { status: 400 });
    }

    const where: any = {
      isDeleted: false,
    };

    if (targetTenantId) {
      where.tenantId = targetTenantId;
    }

    if (unread) {
      where.logs = {
        none: {
          userId: session.user.id
        }
      };
    }

    if (category && category !== 'ALL') {
      where.category = category;
    }

    if (status !== 'ALL') {
      where.status = status;
    }

    const announcements = await prisma.announcement.findMany({
      where,
      include: {
        tenant: {
          select: {
            name: true
          }
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            logs: true,
          }
        },
        logs: {
          where: {
            userId: session.user.id
          }
        },
        likes: {
          where: {
            userId: session.user.id
          }
        }
      } as any,
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' }
      ] as any,
    });

    const enriched = (announcements as any[]).map(acc => {
      const isRead = acc.logs && acc.logs.length > 0;
      const isLiked = acc.likes && acc.likes.length > 0;
      const isConfirmed = acc.logs && acc.logs[0]?.isConfirmed;
      return {
         ...acc,
         isRead,
         isLiked,
         isConfirmed,
         company: acc.tenant?.name || 'Süper Admin / Genel'
      };
    });

    return NextResponse.json({ data: enriched });
  } catch (error: any) {
    console.error('Error fetching announcements:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
    });

    if (!user || user.role === 'EMPLOYEE') {
      return NextResponse.json({ error: 'Yetkiniz bulunmamaktadır.' }, { status: 403 });
    }

    const data = await request.json();
    const { 
      title, content, priority, targetType, targetIds, 
      status, category, isPinned, expiryDate, scheduledPublishDate,
      attachments, videoUrl, aiRiskScore,
      requiresConfirmation, hasSurvey, surveyQuestion, surveyOptions, hasAudio,
      sendPushNotification, sendSlackTeams
    } = data;

    let finalStatus = status || 'DRAFT';
    let approveStatus = 'APPROVED';

    // AI Check logic
    if (aiRiskScore === 'VERY_HIGH') {
       finalStatus = 'PENDING_APPROVAL';
       approveStatus = 'PENDING';
    } 
    
    // Handle Scheduled
    if (scheduledPublishDate && finalStatus === 'PUBLISHED') {
      finalStatus = 'SCHEDULED';
    }

    const number = `HIPO-${Date.now().toString().slice(-6)}`;

    const announcement = await prisma.announcement.create({
      data: {
        tenantId: user.tenantId!,
        title,
        content,
        priority: priority || 'NORMAL',
        status: finalStatus,
        category: category || 'GENERAL',
        isPinned: isPinned || false,
        requiresConfirmation: requiresConfirmation || false,
        hasSurvey: hasSurvey || false,
        surveyQuestion,
        surveyOptions: surveyOptions || '[]',
        hasAudio: hasAudio || false,
        targetType: targetType || 'ALL',
        targetIds: targetIds ? JSON.stringify(targetIds) : null,
        scheduledPublishDate: scheduledPublishDate ? new Date(scheduledPublishDate) : null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        attachments: attachments ? JSON.stringify(attachments) : '[]',
        videoUrl,
        authorId: user.id,
        aiRiskScore,
        approveStatus,
        number,
        publishDate: finalStatus === 'PUBLISHED' ? new Date() : null
      } as any
    });

    // Mock External Notifications
    if (finalStatus === 'PUBLISHED') {
       if (sendPushNotification) console.log(`[PUSH] Sending notification to target audience for: ${title}`);
       if (sendSlackTeams) console.log(`[SLACK/TEAMS] Posting summary to channels for: ${title}`);
       void broadcastAnnouncementMails(
         user.tenantId!,
         { id: announcement.id, title, content, priority: priority || 'NORMAL', targetType: targetType || 'ALL' },
         user.username || session.user.name || undefined
       );
    }

    return NextResponse.json({ data: announcement });
  } catch (error: any) {
    console.error('Error creating announcement:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
