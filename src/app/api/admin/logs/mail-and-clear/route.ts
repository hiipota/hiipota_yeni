import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { sendMail, auditLogExportTemplate } from "@/lib/mailer";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { tenantId, beforeDate, search, ids } = await req.json();

    let where: any = {};
    if (ids && Array.isArray(ids) && ids.length > 0) {
      where.id = { in: ids };
    } else {
      if (tenantId) where.tenantId = tenantId;
      if (beforeDate) where.createdAt = { lt: new Date(beforeDate) };
      if (search) {
        where.OR = [
          { content: { contains: search } },
          { type: { contains: search } },
          { user: { username: { contains: search } } }
        ];
      }
    }

    const logs = await prisma.activity.findMany({ 
        where, 
        include: { 
            user: { select: { username: true } }, 
            tenant: { select: { name: true } } 
        },
        orderBy: { createdAt: 'desc' }
    });

    if (logs.length === 0) {
      return NextResponse.json({ error: "İşlem yapılacak kayıt bulunamadı." }, { status: 400 });
    }

    // Send Mail
    const mailResult = await sendMail(
        session.user.email!,
        "Sistem Denetim Kayıtları İhracı",
        auditLogExportTemplate(session.user.name || session.user.email!, logs)
    );

    if (!mailResult.success) {
        return NextResponse.json({ error: "Mail gönderilemedi: " + mailResult.error }, { status: 500 });
    }

    // Perform deletion
    const deleteResult = await prisma.activity.deleteMany({ where });

    // Record activity
    await logActivity({
        tenantId: session.user.tenantId || "SYSTEM",
        userId: session.user.id,
        type: "LOG_EXPORT_AND_CLEAR",
        content: `${deleteResult.count} adet günlük kaydı mail ile gönderildi ve sistemden temizlendi.`,
        metadata: { count: deleteResult.count, recipient: session.user.email }
    });

    return NextResponse.json({ success: true, count: deleteResult.count });
  } catch (error) {
    console.error("Mail and clear error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
