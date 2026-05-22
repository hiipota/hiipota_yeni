import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const user = session.user as any;
    const isSuperAdmin = user.role === "SUPER_ADMIN";
    const isEmployee = user.role === "EMPLOYEE";

    const { searchParams } = req.nextUrl;
    // Security: Only SUPER_ADMIN can override tenantId
    const tenantId = (isSuperAdmin && searchParams.get("tenantId")) 
      ? searchParams.get("tenantId") 
      : user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    // Security: Normal employees should not see company-wide distribution analytics
    if (isEmployee) {
       return NextResponse.json({ error: "Access denied to corporate analytics" }, { status: 403 });
    }

    // 1. Department Distribution
    const deptDistribution = await prisma.employee.groupBy({
      by: ['department'],
      where: { tenantId, employmentStatus: "ACTIVE" },
      _count: { _all: true }
    });

    // 2. Gender Distribution
    const genderDistribution = await prisma.employee.groupBy({
      by: ['gender'],
      where: { tenantId, employmentStatus: "ACTIVE" },
      _count: { _all: true }
    });

    // 3. Employee Trends (Last 6 Months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const employees = await prisma.employee.findMany({
      where: { tenantId, hireDate: { gte: sixMonthsAgo } },
      select: { hireDate: true, terminationDate: true }
    });

    const monthNames = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
    const trends: Record<string, { month: string, hired: number, left: number }> = {};
    
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      trends[key] = { month: monthNames[d.getMonth()], hired: 0, left: 0 };
    }

    employees.forEach(emp => {
      if (emp.hireDate) {
        const key = `${emp.hireDate.getFullYear()}-${emp.hireDate.getMonth()}`;
        if (trends[key]) trends[key].hired++;
      }
      if (emp.terminationDate) {
        const key = `${emp.terminationDate.getFullYear()}-${emp.terminationDate.getMonth()}`;
        if (trends[key]) trends[key].left++;
      }
    });

    // 4. Expense Summary
    const expenses = await prisma.expense.findMany({
      where: { tenantId, status: "APPROVED" },
      select: { amount: true, category: true, expenseDate: true }
    });

    const expenseByCategory = expenses.reduce((acc: any, exp) => {
      acc[exp.category] = (acc[exp.category] || 0) + (exp.amount || 0);
      return acc;
    }, {});

    return NextResponse.json({
      deptData: deptDistribution.map(d => ({ name: d.department || "Diğer", value: d._count._all })),
      genderData: genderDistribution.map(g => ({ name: g.gender || "Belirtilmemiş", value: g._count._all })),
      trendData: Object.values(trends),
      expenseData: Object.entries(expenseByCategory).map(([name, value]) => ({ name, value })),
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
