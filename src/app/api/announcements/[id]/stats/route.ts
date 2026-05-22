import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: announcementId } = await params;

    const logs = await prisma.announcementLog.findMany({
      where: { announcementId },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            photoUrl: true,
            email: true,
          }
        }
      },
      orderBy: { readAt: 'desc' }
    });

    // Toplam okuyan kişi sayısı (tekil)
    const readUsersCount = await prisma.announcementLog.count({
      where: { announcementId, readAt: { not: null } }
    });

    const stats = await (prisma.announcement as any).findUnique({
      where: { id: announcementId },
      select: {
        _count: {
          select: {
            likes: true,
            comments: { where: { isDeleted: false } },
            logs: { where: { isConfirmed: true } }
          }
        }
      }
    });

    return NextResponse.json({
      data: {
        logs,
        readUsersCount,
        confirmedCount: stats?._count.logs || 0,
        likesCount: stats?._count.likes || 0,
        commentsCount: stats?._count.comments || 0
      }
    });
  } catch (error: any) {
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
