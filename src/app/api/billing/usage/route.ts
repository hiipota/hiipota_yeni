import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "COMPANY_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant not found" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      maxEmployees: true,
      licenseStart: true,
      licenseEnd: true,
      name: true
    }
  });

  const employeeCount = await prisma.employee.count({
    where: { tenantId, employmentStatus: "ACTIVE" }
  });

  return NextResponse.json({
    usage: {
      employees: {
        current: employeeCount,
        max: tenant?.maxEmployees || 0,
        percent: ((employeeCount / (tenant?.maxEmployees || 1)) * 100).toFixed(1)
      }
    },
    license: {
      start: tenant?.licenseStart,
      end: tenant?.licenseEnd,
      status: tenant?.licenseEnd && new Date(tenant.licenseEnd) > new Date() ? "ACTIVE" : "EXPIRED"
    }
  });
}
