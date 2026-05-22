import { prisma } from "./src/lib/prisma";

async function check() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const pendingApprovals = await prisma.leaveApproval.count({
    where: { status: "PENDING" }
  });

  const onLeaveToday = await prisma.leaveRequest.count({
    where: {
      status: "APPROVED",
      startDate: { lte: today },
      endDate: { gte: today }
    }
  });

  const topBalances = await prisma.leaveBalance.findMany({
    where: { leaveTypeCode: "ANNUAL_PAID", year: today.getFullYear() },
    include: {
      employee: { select: { firstName: true, lastName: true } },
      tenant: { select: { name: true } }
    },
    orderBy: { entitledDays: 'desc' },
    take: 5
  });

  console.log({
    pendingApprovals,
    onLeaveToday,
    topBalances: topBalances.map(b => `${b.employee.firstName} - ${b.tenant.name}: ${b.entitledDays}`)
  });
}

check();
