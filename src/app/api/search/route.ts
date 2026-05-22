import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q");

  if (!query || query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const tenantId = session.user.tenantId;
  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  
  if (!isSuperAdmin && !tenantId) {
    return NextResponse.json({ results: [] });
  }

  const tenantFilter = isSuperAdmin ? {} : { tenantId: tenantId as string };
  const isEmployee = session.user.role === "EMPLOYEE";
  const employeeId = (session.user as any).employeeId;

  // Security: Normal employees should not be able to search all other employees or assets
  // They can only search for themselves and announcements.
  const employeeSearchFilter = isEmployee ? { id: employeeId } : {};
  const assetSearchFilter = isEmployee ? { employeeId: employeeId } : {};

  // Parallel search across tables
  const [employees, announcements, assets] = await Promise.all([
    prisma.employee.findMany({
      where: {
        ...tenantFilter,
        ...employeeSearchFilter,
        OR: [
          { firstName: { contains: query } },
          { lastName: { contains: query } },
          { email: { contains: query } }
        ]
      },
      take: 5,
      select: { id: true, firstName: true, lastName: true, email: true }
    }),
    prisma.announcement.findMany({
      where: {
        ...tenantFilter,
        title: { contains: query },
        status: "PUBLISHED"
      },
      take: 5,
      select: { id: true, title: true, status: true }
    }),
    prisma.asset.findMany({
      where: {
        ...tenantFilter,
        ...assetSearchFilter,
        name: { contains: query }
      },
      take: 5,
      select: { id: true, name: true, category: true }
    })
  ]);

  const results = [
    ...employees.map(e => ({ type: "Personel", title: `${e.firstName} ${e.lastName}`, id: e.id, link: `/panel/employees` })),
    ...announcements.map(a => ({ type: "Duyuru", title: a.title, id: a.id, link: `/panel/announcements` })),
    ...assets.map(a => ({ type: "Zimmet", title: a.name, id: a.id, link: `/panel/assets` }))
  ];

  return NextResponse.json({ results });
}
