import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  
  if (session?.user?.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  try {
    const { tenantId, beforeDate, search, all, ids } = await req.json();

    let where: any = {};
    
    if (ids && Array.isArray(ids) && ids.length > 0) {
      where.id = { in: ids };
    } else if (all) {
      where = {}; // Delete everything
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

    // Get counts per tenant before deletion
    const logsPerTenant = await prisma.activity.groupBy({
      by: ['tenantId'],
      where: where,
      _count: true
    });

    const totalCount = logsPerTenant.reduce((acc, curr) => acc + curr._count, 0);

    if (totalCount === 0) {
      return NextResponse.json({ success: true, count: 0, message: "Silinecek kayıt bulunamadı." });
    }

    // Perform deletion
    await prisma.activity.deleteMany({ where });

    // Create a record of this deletion activity for each affected tenant
    for (const item of logsPerTenant) {
      if (!item.tenantId) continue;
      
      await logActivity({
        tenantId: item.tenantId,
        userId: session.user.id,
        type: "LOG_DELETION",
        category: "SECURITY",
        content: `${item._count} adet sistem günlüğü Süper Admin tarafından ${ids ? 'seçilerek' : 'filtreli'} silindi.`,
        metadata: { deletedCount: item._count, executor: session.user.email, filters: { beforeDate, search, selection: !!ids } }
      });
    }

    // Also log a global one for super admin
    await logActivity({
      tenantId: session.user.tenantId || "SYSTEM",
      userId: session.user.id,
      type: "LOG_DELETION",
      category: "SECURITY",
      content: `Sistemdeki ${totalCount} adet günlük kaydı Süper Admin tarafından temizlendi.`,
      metadata: { deletedCount: totalCount, executor: session.user.email, filters: { beforeDate, search, selection: !!ids } }
    });

    return NextResponse.json({ success: true, count: totalCount });
  } catch (error) {
    console.error("Log deletion error:", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
