import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { id } = params;

  const history = await prisma.assetAssignment.findMany({
    where: { assetId: id },
    include: {
      employee: { select: { firstName: true, lastName: true } }
    },
    orderBy: { assignedAt: "desc" }
  });

  return NextResponse.json({ history });
}
