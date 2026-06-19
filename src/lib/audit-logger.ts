import { prisma } from "./prisma";

export async function logSystemEvent(
  tenantId: string,
  userId: string | null,
  action: string,
  moduleName: string,
  details: string,
  ipAddress?: string
) {
  try {
    await prisma.systemAuditLog.create({
      data: {
        tenantId,
        userId,
        action,
        module: moduleName,
        details,
        ipAddress: ipAddress || null,
      },
    });
  } catch (err) {
    console.error("Audit log error:", err);
  }
}
