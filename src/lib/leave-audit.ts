import { prisma } from "@/lib/prisma";

export async function logLeaveAction(tenantId: string, actorId: string, action: string, details: string, leaveRequestId?: string) {
  return prisma.leaveAuditLog.create({
    data: {
      tenantId,
      actorId,
      action,
      details,
      leaveRequestId,
    }
  });
}
