import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId! }
    });

    return NextResponse.json({ 
      data: { 
        companyTemplates, 
        globalTemplates,
        confirmationCc: tenant?.announcementConfirmationCc || ""
      } 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'COMPANY_ADMIN')) {
      return NextResponse.json({ error: 'Yetkisiz işlem' }, { status: 403 });
    }

    const { type, subject, body, isActive, confirmationCc } = await request.json();
    const tenantId = user.role === 'SUPER_ADMIN' ? null : user.tenantId;

    if (tenantId) {
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { announcementConfirmationCc: confirmationCc }
      });
    }

    const template = await prisma.announcementMailTemplate.upsert({
      where: {
        tenantId_type: {
          tenantId: tenantId as string,
          type
        }
      },
      update: { subject, body, isActive },
      create: { tenantId, type, subject, body, isActive }
    });

    return NextResponse.json({ data: template });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
