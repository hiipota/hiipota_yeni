import { prisma } from "./prisma";

interface LogActivityParams {
  tenantId: string;
  userId?: string;
  type: string;
  category?: string;
  content: string;
  metadata?: any;
  ipAddress?: string;
}

/**
 * Sistem aktivitelerini veritabanına kaydeder.
 * Anomali tespiti mantığı içerir.
 */
export async function logActivity({
  tenantId,
  userId,
  type,
  category = "GENERAL",
  content,
  metadata,
  ipAddress
}: LogActivityParams) {
  try {
    // Activity kaydı
    await prisma.activity.create({
      data: {
        tenantId,
        userId,
        type,
        category,
        content,
        ipAddress,
        metadata: metadata ? JSON.stringify(metadata) : null,
      }
    });

    // Kritik İşlem: Toplu Log Silme Tespiti (Anomaly)
    if (type === "LOG_DELETION" && metadata?.deletedCount > 500) {
      // @ts-ignore - Anomaly modeli dinamik olabilir
      if (prisma.anomaly) {
        // @ts-ignore
        await prisma.anomaly.create({
          data: {
            tenantId,
            type: "MASS_DELETE",
            severity: "HIGH",
            content: `Süper Admin tarafından tek seferde ${metadata.deletedCount} adet log silindi.`
          }
        });
      }
    }

  } catch (error) {
    console.error("Activity logging failed:", error);
  }
}
