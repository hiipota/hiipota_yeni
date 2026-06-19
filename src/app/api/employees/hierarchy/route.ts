import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { resolveScopedTenantId } from "@/lib/tenant-auth";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const scope = resolveScopedTenantId(session, searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    const employees = await prisma.employee.findMany({
      where: { tenantId, employmentStatus: "ACTIVE" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        title: true,
        department: true,
        photoUrl: true,
        reportingManagerId: true,
      },
    });

    // Build tree structure
    const map = new Map();
    const roots: any[] = [];

    employees.forEach(emp => {
      map.set(emp.id, { ...emp, children: [] });
    });

    employees.forEach(emp => {
      if (emp.reportingManagerId && map.has(emp.reportingManagerId)) {
        map.get(emp.reportingManagerId).children.push(map.get(emp.id));
      } else {
        roots.push(map.get(emp.id));
      }
    });

    return NextResponse.json({ roots });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
