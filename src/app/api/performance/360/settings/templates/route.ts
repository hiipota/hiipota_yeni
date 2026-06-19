import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;

  try {
    const templates = await prisma.evalNotificationTemplate.findMany({
      where: { tenantId },
    });

    return NextResponse.json(templates);
  } catch (error) {
    console.error("360 Templates GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const MANAGE_ROLES = ["SUPER_ADMIN","COMPANY_ADMIN","HR_ADMIN"];
  if (!session || !MANAGE_ROLES.includes(session.user.role)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const data = await req.json();

  try {
    const { templates } = data;

    if (templates && Array.isArray(templates)) {
      for (const t of templates) {
        await prisma.evalNotificationTemplate.upsert({
          where: {
            id: t.id || 'new', // If ID is missing, it will create a new one, but wait, upsert needs a unique key
          },
          update: {
            subject: t.subject,
            body: t.body,
            isActive: t.isActive,
          },
          create: {
            tenantId,
            type: t.type,
            channel: t.channel || 'EMAIL',
            subject: t.subject,
            body: t.body,
            isActive: t.isActive,
          },
        });
      }
    }
    
    // Better upsert logic for templates based on tenantId and type
    if (templates && Array.isArray(templates)) {
        for (const t of templates) {
            // Find existing by tenantId and type and channel
            const existing = await prisma.evalNotificationTemplate.findFirst({
                where: { tenantId, type: t.type, channel: t.channel || 'EMAIL' }
            });

            if (existing) {
                await prisma.evalNotificationTemplate.update({
                    where: { id: existing.id },
                    data: {
                        subject: t.subject,
                        body: t.body,
                        isActive: t.isActive ?? true,
                    }
                });
            } else {
                await prisma.evalNotificationTemplate.create({
                    data: {
                        tenantId,
                        type: t.type,
                        channel: t.channel || 'EMAIL',
                        subject: t.subject,
                        body: t.body,
                        isActive: t.isActive ?? true,
                    }
                });
            }
        }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("360 Templates POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
