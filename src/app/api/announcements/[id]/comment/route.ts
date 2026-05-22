import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: announcementId } = await params;
    const { content } = await request.json();

    if (!content) {
      return NextResponse.json({ error: 'Content required' }, { status: 400 });
    }

    const comment = await prisma.announcementComment.create({
      data: {
        announcementId,
        userId: session.user.id,
        content,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            photoUrl: true,
          }
        }
      }
    });

    return NextResponse.json({ data: comment });
  } catch (error: any) {
    console.error('Error adding comment:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const { id: announcementId } = await params;

    const comments = await prisma.announcementComment.findMany({
      where: {
        announcementId,
        isDeleted: false,
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true,
            photoUrl: true,
          }
        }
      },
      orderBy: {
        createdAt: 'asc',
      }
    });

    return NextResponse.json({ data: comments });
  } catch (error: any) {
    console.error('Error fetching comments:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
