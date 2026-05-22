// src/app/api/movements/stats/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const tenantId = session.user.tenantId as string;
  const now = new Date();
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

  const [
    totalEmployees,
    hiresLastMonth,
    exitsLastMonth,
    promotionsLastMonth,
    activeWorkflows,
  ] = await Promise.all([
    prisma.employee.count({ where: { tenantId } }),
    prisma.employeeJobHistory.count({
      where: {
        employee: { tenantId: tenantId },
        changeType: "HIRE",
        effectiveDate: { gte: lastMonth },
      },
    }),
    prisma.employeeJobHistory.count({
      where: {
        employee: { tenantId: tenantId },
        changeType: "EXIT",
        effectiveDate: { gte: lastMonth },
      },
    }),
    prisma.employeeJobHistory.count({
      where: {
        employee: { tenantId: tenantId },
        changeType: "POSITION",
        effectiveDate: { gte: lastMonth },
      },
    }),
    prisma.workflowInstance.count({
      where: {
        tenantId,
        status: { in: ["PENDING", "IN_PROGRESS"] },
      },
    }),
  ]);

  const turnoverRate = totalEmployees > 0 ? ((exitsLastMonth / totalEmployees) * 100).toFixed(2) : "0";

  return NextResponse.json({
    stats: {
      totalEmployees,
      hiresLastMonth,
      exitsLastMonth,
      promotionsLastMonth,
      turnoverRate: parseFloat(turnoverRate as string),
      activeWorkflows,
    },
  });
}
