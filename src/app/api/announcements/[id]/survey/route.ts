import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { response } = await request.json();
    const announcementId = params.id;
    const userId = session.user.id;

    // Update or Create Log
    const log = await prisma.announcementLog.upsert({
      where: {
        id: (await prisma.announcementLog.findFirst({
          where: { announcementId, userId }
        }))?.id || 'new'
      },
      update: {
        surveyResponse: response
      },
      create: {
        announcementId,
        userId,
        surveyResponse: response,
        versionRead: 1 // Default
      }
    });

    return NextResponse.json({ data: log });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
