import { prisma } from "@/lib/prisma";

export async function createLeaveTypeVersion(leaveTypeId: string, actorId: string, reason: string) {
  const leaveType = await prisma.leaveType.findUnique({
    where: { id: leaveTypeId }
  });

  if (!leaveType) return;

  const latestVersion = await prisma.leaveVersion.findFirst({
    where: { leaveTypeId },
    orderBy: { versionNumber: "desc" }
  });

  const nextVersionNumber = (latestVersion?.versionNumber || 0) + 1;

  return prisma.leaveVersion.create({
    data: {
      tenantId: leaveType.tenantId,
      leaveTypeId,
      versionNumber: nextVersionNumber,
      dataJson: JSON.stringify(leaveType),
      changedById: actorId,
      changeReason: reason
    }
  });
}
