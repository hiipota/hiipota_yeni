import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { restoreTenant, purgeBackup, runAutoPurge } from "@/lib/tenant-backup";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  try {
    await runAutoPurge();
  } catch (error) {
    console.error("Auto purge error:", error);
  }

  try {
    const backups = await prisma.tenantBackup.findMany({
      orderBy: { deletedAt: "desc" }
    });

    const now = new Date();

    const formattedBackups = backups.map(b => {
      const expires = new Date(b.expiresAt);
      const diffTime = expires.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return {
        ...b,
        remainingDays: diffDays > 0 ? diffDays : 0,
        isExpired: diffTime <= 0 || b.isPurged
      };
    });

    return NextResponse.json({ backups: formattedBackups });
  } catch (error: any) {
    console.error("Fetch backups error:", error);
    return NextResponse.json({ error: "Yedekler yüklenirken bir hata oluştu" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { backupId } = body;

    if (!backupId) {
      return NextResponse.json({ error: "Backup ID gerekli" }, { status: 400 });
    }

    const backup = await prisma.tenantBackup.findUnique({
      where: { id: backupId }
    });

    if (!backup) {
      return NextResponse.json({ error: "Yedek bulunamadı" }, { status: 404 });
    }

    if (backup.isPurged) {
      return NextResponse.json({ error: "Bu yedek dosyası zaten kalıcı olarak yok edilmiş ve geri yüklenemez." }, { status: 400 });
    }

    const tenant = await restoreTenant(backup.backupPath);

    await purgeBackup(backup.backupPath);
    await prisma.tenantBackup.delete({
      where: { id: backupId }
    });

    return NextResponse.json({ success: true, message: `Şirket (${tenant.name}) başarıyla geri yüklendi.`, tenantId: tenant.id });
  } catch (error: any) {
    console.error("Restore backup error:", error);
    return NextResponse.json({ error: "Geri yükleme başarısız oldu", details: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  try {
    const backupId = req.nextUrl.searchParams.get("backupId");
    if (!backupId) {
      return NextResponse.json({ error: "Backup ID gerekli" }, { status: 400 });
    }

    const backup = await prisma.tenantBackup.findUnique({
      where: { id: backupId }
    });

    if (!backup) {
      return NextResponse.json({ error: "Yedek bulunamadı" }, { status: 404 });
    }

    await purgeBackup(backup.backupPath);

    const updated = await prisma.tenantBackup.update({
      where: { id: backupId },
      data: {
        isPurged: true,
        purgedAt: new Date()
      }
    });

    return NextResponse.json({ success: true, message: "Yedek dosyası kalıcı olarak yok edildi.", backup: updated });
  } catch (error: any) {
    console.error("Purge backup error:", error);
    return NextResponse.json({ error: "Kalıcı silme işlemi başarısız", details: error.message }, { status: 500 });
  }
}