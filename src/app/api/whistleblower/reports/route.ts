import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const userRole = session.user.role;
    if (!MANAGE_ROLES.includes(userRole)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const isSuperAdmin = userRole === "SUPER_ADMIN";
    let tenantId = session.user.tenantId;

    if (isSuperAdmin) {
      const requestedTenant = req.nextUrl.searchParams.get("tenantId");
      if (requestedTenant !== null) {
        tenantId = requestedTenant === "" ? null : requestedTenant;
      }
    }

    if (!tenantId && !isSuperAdmin) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    const reports = await prisma.whistleblowerReport.findMany({
      where: tenantId ? { tenantId } : undefined,
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(reports);
  } catch (err: any) {
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
