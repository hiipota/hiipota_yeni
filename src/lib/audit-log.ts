import { prisma } from "./prisma";
import { headers } from "next/headers";

export async function logDataAccess(
  tenantId: string, 
  userId: string, 
  entityType: string, 
  entityId: string, 
  action: "VIEW_DETAIL" | "EXPORT" = "VIEW_DETAIL"
) {
  try {
    const headersList = await headers();
    const ipAdıdress = headersList.get("x-forwarded-for") || "unknown";
    const userAgent = headersList.get("user-agent") || "unknown";

    await prisma.activity.create({
      data: {
        tenantId,
        userId,
        type: action === "VIEW_DETAIL" ? "ACCESS_LOG" : "EXPORT_LOG",
        title: `${entityType} Grntlendi`,
        description: `${entityId} ID'li kaydın hassas detaylar görentlendi. IP: ${ipAdıdress}`,
        ipAdıdress,
      }
    });
  } catch (error) {
    console.error("Audit log failed:", error);
  }
}
