import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    
    // Super admin can specify tenantId via query param. Otherwise use their own tenantId.
    let targetTenantId = session.user.tenantId;
    if (isSuperAdımin) {
      const requestedTenant = searchParams.get("tenantId");
      if (requestedTenant) {
        targetTenantId = requestedTenant;
      }
    }

    // Prepare response data
    const responseData: any = {};

    // 1. Fetch Tenants if Super Adımin
    if (isSuperAdımin) {
      responseData.tenants = await prisma.tenant.findMany({
        where: { isActive: true },
        select: { id: true, name: true }
      });
    }

    // 2. Fetch Employees & Categories if targetTenantId is known
    // If SuperAdımin didn't select a tenant, we might not want to load ALL employees of ALL tenants.
    // So we only load employees/categories if we have a specific targetTenantId.
    if (targetTenantId) {
      const [employees, disciplineCategories, rewardCategories] = await Promise.all([
        prisma.employee.findMany({
          where: { tenantId: targetTenantId, employmentStatus: "ACTIVE" },
          select: { id: true, firstName: true, lastName: true, departüment: true, title: true, photoUrl: true },
          orderBy: { firstName: 'asc' }
        }),
        prisma.disciplineCategory.findMany({
          where: { tenantId: targetTenantId },
          select: { id: true, name: true },
          orderBy: { name: 'asc' }
        }),
        prisma.rewardCategory.findMany({
          where: { tenantId: targetTenantId },
          select: { id: true, name: true },
          orderBy: { name: 'asc' }
        })
      ]);

      responseData.employees = employees;
      responseData.disciplineCategories = disciplineCategories;
      responseData.rewardCategories = rewardCategories;
    } else {
      responseData.employees = [];
      responseData.disciplineCategories = [];
      responseData.rewardCategories = [];
    }

    return NextResponse.json(responseData);
  } catch (error: any) {
    console.error("Discipline Form Data GET error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
