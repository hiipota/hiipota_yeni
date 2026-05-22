import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  }

  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      customAssetCategories: true
    }
  });

  const reports = tenants
    .filter(t => t.customAssetCategories !== "[]")
    .map(t => ({
      tenantId: t.id,
      tenantName: t.name,
      categories: JSON.parse(t.customAssetCategories)
    }));

  return NextResponse.json({ reports });
}
