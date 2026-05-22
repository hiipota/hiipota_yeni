import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import nodemailer from 'nodemailer';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const announcementId = params.id;
    const userId = session.user.id;

    const announcement = await prisma.announcement.findUnique({
      where: { id: announcementId },
      include: { tenant: true }
    });

    if (!announcement) return NextResponse.json({ error: 'Announcement not found' }, { status: 404 });

    // Update or Create Log
    const log = await prisma.announcementLog.upsert({
      where: {
        // We don't have a unique constraint on announcementId_userId yet in schema, 
        // but normally we'd want one. For now findMany or findFirst.
        id: (await prisma.announcementLog.findFirst({
          where: { announcementId, userId }
        }))?.id || 'new'
      },
      update: {
        isConfirmed: true,
        confirmedAt: new Date()
      },
      create: {
        announcementId,
        userId,
        isConfirmed: true,
        confirmedAt: new Date(),
        versionRead: announcement.version
      }
    });

    // Send Mail Logic
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user && user.email) {
      // Setup transporter (this would typically be in a lib)
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.example.com',
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER || 'user',
          pass: process.env.SMTP_PASS || 'pass',
        },
      });

      const mailBody = `
        <h3>Duyuru Onay Teyidi</h3>
        <p>Sayın ${user.firstName} ${user.lastName},</p>
        <p>Aşağıdaki duyuruyu <b>${new Date().toLocaleString('tr-TR')}</b> tarihinde okuduğunuzu ve anladığınızı onayladınız.</p>
        <hr/>
        <h4>${announcement.title}</h4>
        <p>${announcement.content.substring(0, 500)}...</p>
        <hr/>
        <p>Bu bir sistem bildirisidir.</p>
      `;

      const mailOptions: any = {
        from: '"Hiipota Duyuru" <duyuru@hiipota.com>',
        to: user.email,
        subject: `Duyuru Onay Teyidi: ${announcement.title}`,
        html: mailBody,
      };

      // Add CC if specified in tenant settings
      if (announcement.tenant.announcementConfirmationCc) {
        mailOptions.cc = announcement.tenant.announcementConfirmationCc;
      }

      // Try sending (swallow error for demo/seed compatibility if SMTP not set)
      try {
        await transporter.sendMail(mailOptions);
      } catch (e) {
        console.error('Mail sending failed (Confirmation):', e.message);
      }
    }

    return NextResponse.json({ data: log });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
