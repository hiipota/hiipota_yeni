import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // CustomFieldDefinition'ları çek, tenant bilgisiyle birlikte
  const customFields = await prisma.customFieldDefinition.findMany({
    include: {
      tenant: {
        select: { name: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  const formattedFields = customFields.map(f => ({
    id: f.id,
    name: f.name,
    type: f.type,
    tenantId: f.tenantId,
    tenantName: f.tenant.name,
    createdAt: f.createdAt.toISOString()
  }));

  return NextResponse.json({ fields: formattedFields });
}
