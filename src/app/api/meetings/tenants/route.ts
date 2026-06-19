import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

import { isTenantAdmin } from "@/lib/tenant-auth";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!isTenantAdmin(session)) {
      return NextResponse.json({ error: "Forbidden. Sadece Admin veya Super Admin sirket secebilir." }, { status: 403 });
    }

    const tenants = await prisma.tenant.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json(tenants);
  } catch (error: any) {
    console.error("GET tenants error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}